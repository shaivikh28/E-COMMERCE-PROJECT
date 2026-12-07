package com.ecommerce.backend.service;

import com.ecommerce.backend.dto.PaymentRequest;
import com.ecommerce.backend.dto.PaymentResponse;
import com.ecommerce.backend.entity.Customer;
import com.ecommerce.backend.entity.Payment;
import com.ecommerce.backend.entity.SalesOrder;
import com.ecommerce.backend.exception.ResourceNotFoundException;
import com.ecommerce.backend.repository.PaymentRepository;
import com.ecommerce.backend.repository.SalesOrderRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class PaymentServiceTest {

    @Mock SalesOrderRepository orders;
    @Mock PaymentRepository payments;
    PaymentService service;
    SalesOrder order;

    @BeforeEach
    void setUp() {
        service = new PaymentService(orders, payments, new SimulatedPaymentGateway());
        Customer c = new Customer();
        c.setCustomerId(1);
        order = new SalesOrder();
        order.setOrderId(7L);
        order.setCustomer(c);
        order.setStatus("PLACED");
        order.setOrderDate(LocalDateTime.now());
        order.setSubtotal(new BigDecimal("100.00"));
        order.setTaxAmount(new BigDecimal("18.00"));
        order.setGrandTotal(new BigDecimal("118.00"));
        when(orders.findByIdForUpdate(7L)).thenReturn(Optional.of(order));
        when(orders.existsById(7L)).thenReturn(true);
        when(payments.save(any(Payment.class))).thenAnswer(i -> {
            Payment p = i.getArgument(0);
            if (p.getPaymentId() == null) p.setPaymentId(1L);
            return p;
        });
    }

    private static String futureExpiry() {
        YearMonth ym = YearMonth.now().plusYears(2);
        return String.format("%02d/%02d", ym.getMonthValue(), ym.getYear() % 100);
    }

    private static PaymentRequest upi(String id) { return new PaymentRequest("UPI", id, null, null, null, null); }
    private static PaymentRequest card(String number) { return new PaymentRequest("CARD", null, number, "Asha Rao", futureExpiry(), "123"); }

    @Test
    void upiPayment_marksOrderPaid_forTheFullGrandTotal() {
        PaymentResponse r = service.pay(7L, upi("success@upi"));
        assertEquals("PAID", r.status());
        assertEquals(0, new BigDecimal("118.00").compareTo(r.amount()));
        assertTrue(r.reference().startsWith("UPI-"));
        assertEquals("PAID", order.getPaymentStatus());
        assertEquals("UPI", order.getPaymentMethod());
    }

    @Test
    void cardPayment_succeeds_andNeverStoresCardNumberOrCvv() {
        PaymentResponse r = service.pay(7L, card("4111 1111 1111 1111"));
        assertEquals("PAID", r.status());
        assertTrue(r.message().contains("1111"));
        ArgumentCaptor<Payment> saved = ArgumentCaptor.forClass(Payment.class);
        verify(payments).save(saved.capture());
        String stored = saved.getValue().getGatewayMessage() + saved.getValue().getPaymentReference();
        assertFalse(stored.contains("4111111111111111"));
        assertFalse(stored.toLowerCase().contains("cvv"));
    }

    @Test
    void declinedCard_isRecordedAsFailed_andCanBeRetried() {
        PaymentResponse failed = service.pay(7L, card("4000000000000002"));
        assertEquals("FAILED", failed.status());
        assertEquals("FAILED", order.getPaymentStatus());
        PaymentResponse retry = service.pay(7L, upi("success@upi"));
        assertEquals("PAID", retry.status());
        assertEquals("PAID", order.getPaymentStatus());
    }

    @Test
    void declinedUpi_isFailed() {
        assertEquals("FAILED", service.pay(7L, upi("fail@upi")).status());
    }

    @Test
    void invalidInput_isRejected_andNothingIsSaved() {
        assertThrows(IllegalArgumentException.class, () -> service.pay(7L, card("4111111111111112")));
        assertThrows(IllegalArgumentException.class, () -> service.pay(7L, upi("not-a-upi")));
        assertThrows(IllegalArgumentException.class, () -> service.pay(7L, new PaymentRequest("BITCOIN", null, null, null, null, null)));
        assertThrows(IllegalArgumentException.class, () -> service.pay(7L, null));
        verify(payments, never()).save(any());
        assertEquals("UNPAID", order.getPaymentStatus());
    }

    @Test
    void cashOnDelivery_isPending() {
        PaymentResponse r = service.pay(7L, new PaymentRequest("cod", null, null, null, null, null));
        assertEquals("PENDING", r.status());
        assertEquals("PENDING", order.getPaymentStatus());
        assertEquals("COD", order.getPaymentMethod());
    }

    @Test
    void paidPendingCancelledOrRefundedOrdersCannotBePaidAgain() {
        service.pay(7L, upi("success@upi"));
        assertThrows(IllegalArgumentException.class, () -> service.pay(7L, upi("success@upi")));
        order.setPaymentStatus("PENDING");
        assertThrows(IllegalArgumentException.class, () -> service.pay(7L, upi("success@upi")));
        order.setPaymentStatus("REFUNDED");
        assertThrows(IllegalArgumentException.class, () -> service.pay(7L, upi("success@upi")));
        order.setPaymentStatus("UNPAID");
        order.setStatus("CANCELLED");
        assertThrows(IllegalArgumentException.class, () -> service.pay(7L, upi("success@upi")));
    }

    @Test
    void unknownOrderIsNotFound() {
        when(orders.findByIdForUpdate(99L)).thenReturn(Optional.empty());
        when(orders.existsById(99L)).thenReturn(false);
        assertThrows(ResourceNotFoundException.class, () -> service.pay(99L, upi("success@upi")));
        assertThrows(ResourceNotFoundException.class, () -> service.history(99L));
    }

    @Test
    void cancellingAPaidOrder_refundsIt() {
        order.setPaymentMethod("UPI");
        order.setPaymentStatus("PAID");
        service.applyOrderStatusChange(order, "CANCELLED");
        assertEquals("REFUNDED", order.getPaymentStatus());
        ArgumentCaptor<Payment> refund = ArgumentCaptor.forClass(Payment.class);
        verify(payments).save(refund.capture());
        assertEquals("REFUNDED", refund.getValue().getPaymentStatus());
        assertEquals(0, new BigDecimal("118.00").compareTo(refund.getValue().getAmount()));
    }

    @Test
    void cancellingAnUnpaidOrFailedOrder_createsNoRefund() {
        service.applyOrderStatusChange(order, "CANCELLED");
        order.setPaymentStatus("FAILED");
        service.applyOrderStatusChange(order, "CANCELLED");
        verify(payments, never()).save(any());
        assertEquals("FAILED", order.getPaymentStatus());
    }

    @Test
    void cancellingACodOrder_resetsPaymentToUnpaid() {
        order.setPaymentMethod("COD");
        order.setPaymentStatus("PENDING");
        service.applyOrderStatusChange(order, "CANCELLED");
        assertEquals("UNPAID", order.getPaymentStatus());
    }

    @Test
    void deliveringACodOrder_marksCashCollected_butOnlyForCod() {
        order.setPaymentMethod("COD");
        order.setPaymentStatus("PENDING");
        service.applyOrderStatusChange(order, "SHIPPED");
        assertEquals("PENDING", order.getPaymentStatus());
        service.applyOrderStatusChange(order, "DELIVERED");
        assertEquals("PAID", order.getPaymentStatus());
        verify(payments, times(1)).save(any());

        SalesOrder other = new SalesOrder();
        other.setOrderId(8L);
        other.setGrandTotal(new BigDecimal("10.00"));
        other.setPaymentMethod("UPI");
        other.setPaymentStatus("PENDING");
        service.applyOrderStatusChange(other, "DELIVERED");
        assertEquals("PENDING", other.getPaymentStatus());
    }

    @Test
    void orderWithoutAnyPaymentDataCountsAsUnpaid() {
        assertEquals("UNPAID", new SalesOrder().getPaymentStatus());
    }
}
