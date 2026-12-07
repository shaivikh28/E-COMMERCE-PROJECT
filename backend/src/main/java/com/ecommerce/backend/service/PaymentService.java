package com.ecommerce.backend.service;

import com.ecommerce.backend.dto.PaymentRequest;
import com.ecommerce.backend.dto.PaymentResponse;
import com.ecommerce.backend.entity.Payment;
import com.ecommerce.backend.entity.SalesOrder;
import com.ecommerce.backend.exception.ResourceNotFoundException;
import com.ecommerce.backend.repository.PaymentRepository;
import com.ecommerce.backend.repository.SalesOrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class PaymentService {

    private final SalesOrderRepository orders;
    private final PaymentRepository payments;
    private final PaymentGateway gateway;

    public PaymentService(SalesOrderRepository orders, PaymentRepository payments, PaymentGateway gateway) {
        this.orders = orders;
        this.payments = payments;
        this.gateway = gateway;
    }

    /**
     * Pays an order. A declined payment is saved as a FAILED attempt (the customer may try again);
     * invalid input (bad card number, bad UPI id) is rejected with HTTP 400 and nothing is saved.
     */
    @Transactional
    public PaymentResponse pay(Long orderId, PaymentRequest request) {
        SalesOrder order = orders.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
        if (request == null) {
            throw new IllegalArgumentException("Payment details are required");
        }
        String current = order.getPaymentStatus();
        if (OrderStatusRules.CANCELLED.equals(order.getStatus())) {
            throw new IllegalArgumentException("A cancelled order cannot be paid");
        }
        if (PaymentValidator.PAID.equals(current)) {
            throw new IllegalArgumentException("This order is already paid");
        }
        if (PaymentValidator.PENDING.equals(current)) {
            throw new IllegalArgumentException("Cash on delivery is already selected for this order");
        }
        if (PaymentValidator.REFUNDED.equals(current)) {
            throw new IllegalArgumentException("This order was refunded and cannot be paid again");
        }
        String method = PaymentValidator.requireMethod(request.method());
        PaymentGateway.GatewayResult result = gateway.charge(order.getGrandTotal(), request, orderId);

        Payment saved = payments.save(newPayment(order, method, order.getGrandTotal(), result.status(), result.reference(), result.message()));
        order.setPaymentMethod(method);
        order.setPaymentStatus(result.status());
        orders.save(order);
        return toResponse(saved, orderId);
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> history(Long orderId) {
        if (!orders.existsById(orderId)) {
            throw new ResourceNotFoundException("Order not found: " + orderId);
        }
        return payments.findByOrderId(orderId).stream().map(p -> toResponse(p, orderId)).toList();
    }

    /**
     * Called by OrderService inside the status-change transaction.
     * Cancel a PAID order -> REFUNDED (a refund record is added). Cancel a COD order -> UNPAID.
     * Deliver a COD order -> PAID (cash collected).
     */
    public void applyOrderStatusChange(SalesOrder order, String newStatus) {
        String current = order.getPaymentStatus();
        if (OrderStatusRules.CANCELLED.equals(newStatus)) {
            if (PaymentValidator.PAID.equals(current)) {
                payments.save(newPayment(order, order.getPaymentMethod(), order.getGrandTotal(), PaymentValidator.REFUNDED,
                        "REF-" + order.getOrderId(), "Order cancelled: payment refunded"));
                order.setPaymentStatus(PaymentValidator.REFUNDED);
            } else if (PaymentValidator.PENDING.equals(current)) {
                order.setPaymentStatus(PaymentValidator.UNPAID);
            }
        } else if (OrderStatusRules.DELIVERED.equals(newStatus)
                && PaymentValidator.PENDING.equals(current) && "COD".equals(order.getPaymentMethod())) {
            payments.save(newPayment(order, "COD", order.getGrandTotal(), PaymentValidator.PAID,
                    "COD-" + order.getOrderId(), "Cash collected on delivery"));
            order.setPaymentStatus(PaymentValidator.PAID);
        }
    }

    private Payment newPayment(SalesOrder order, String method, BigDecimal amount, String status, String reference, String message) {
        Payment p = new Payment();
        p.setSalesOrder(order);
        p.setPaymentMethod(method);
        p.setAmount(amount);
        p.setPaymentStatus(status);
        p.setPaymentReference(reference);
        p.setGatewayMessage(message);
        p.setCreatedAt(LocalDateTime.now());
        return p;
    }

    private PaymentResponse toResponse(Payment p, Long orderId) {
        return new PaymentResponse(p.getPaymentId(), orderId, p.getPaymentMethod(), p.getAmount(), p.getPaymentStatus(),
                p.getPaymentReference(), p.getGatewayMessage(), p.getCreatedAt());
    }
}
