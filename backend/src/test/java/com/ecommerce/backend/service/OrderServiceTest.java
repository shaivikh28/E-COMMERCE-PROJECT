package com.ecommerce.backend.service;

import com.ecommerce.backend.dto.CreateOrderRequest;
import com.ecommerce.backend.dto.OrderResponse;
import com.ecommerce.backend.entity.*;
import com.ecommerce.backend.exception.ResourceNotFoundException;
import com.ecommerce.backend.repository.CustomerRepository;
import com.ecommerce.backend.repository.ProductRepository;
import com.ecommerce.backend.repository.SalesOrderRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/** Unit tests of OrderService business rules with mocked repositories (no database). */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class OrderServiceTest {

    @Mock SalesOrderRepository orders;
    @Mock CustomerRepository customers;
    @Mock ProductRepository products;
    @Mock PaymentService paymentService;
    OrderService service;
    Customer customer;

    @BeforeEach
    void setUp() {
        service = new OrderService(orders, customers, products, paymentService, new BigDecimal("0.18"));
        customer = new Customer();
        customer.setCustomerId(1);
        customer.setFullName("Asha Rao");
        when(customers.findById(1)).thenReturn(Optional.of(customer));
        when(orders.save(any(SalesOrder.class))).thenAnswer(i -> {
            SalesOrder o = i.getArgument(0);
            if (o.getOrderId() == null) o.setOrderId(100L);
            return o;
        });
        when(products.save(any(Product.class))).thenAnswer(i -> i.getArgument(0));
    }

    private Product product(int id, String name, String price, int stock, boolean active) {
        Product p = new Product();
        p.setProductId(id);
        p.setSku("SKU-" + id);
        p.setProductName(name);
        p.setUnitPrice(new BigDecimal(price));
        p.setStockQuantity(stock);
        p.setActive(active);
        when(products.findByIdForUpdate(id)).thenReturn(Optional.of(p));
        return p;
    }

    private CreateOrderRequest request(Integer customerId, CreateOrderRequest.Item... items) {
        return new CreateOrderRequest(customerId, List.of(items));
    }

    @Test
    void createsOrderWithCorrectSubtotalTaxAndGrandTotal() {
        product(1, "Keyboard", "100.00", 10, true);
        product(2, "Mouse", "49.99", 5, true);
        OrderResponse r = service.create(request(1, new CreateOrderRequest.Item(1, 2), new CreateOrderRequest.Item(2, 1)));
        assertEquals(0, new BigDecimal("249.99").compareTo(r.subtotal()));
        assertEquals(0, new BigDecimal("45.00").compareTo(r.taxAmount()));
        assertEquals(0, new BigDecimal("294.99").compareTo(r.grandTotal()));
        assertEquals("PLACED", r.status());
        assertEquals(2, r.items().size());
        assertEquals("Asha Rao", r.customerName());
    }

    @Test
    void deductsStockForEveryProduct() {
        Product a = product(1, "Keyboard", "100.00", 10, true);
        Product b = product(2, "Mouse", "49.99", 5, true);
        service.create(request(1, new CreateOrderRequest.Item(1, 2), new CreateOrderRequest.Item(2, 5)));
        assertEquals(8, a.getStockQuantity());
        assertEquals(0, b.getStockQuantity());
    }

    @Test
    void orderStartsWithPlacedHistoryEntry() {
        product(1, "Keyboard", "100.00", 10, true);
        OrderResponse r = service.create(request(1, new CreateOrderRequest.Item(1, 1)));
        assertEquals(1, r.statusHistory().size());
        assertEquals("PLACED", r.statusHistory().get(0).status());
    }

    @Test
    void duplicateProductIdsAreMergedIntoOneLine() {
        Product a = product(1, "Keyboard", "100.00", 10, true);
        OrderResponse r = service.create(request(1, new CreateOrderRequest.Item(1, 2), new CreateOrderRequest.Item(1, 3)));
        assertEquals(1, r.items().size());
        assertEquals(5, r.items().get(0).quantity());
        assertEquals(5, a.getStockQuantity());
    }

    @Test
    void duplicateProductsTogetherExceedingStockAreRejected() {
        Product a = product(1, "Keyboard", "100.00", 4, true);
        assertThrows(IllegalArgumentException.class,
                () -> service.create(request(1, new CreateOrderRequest.Item(1, 2), new CreateOrderRequest.Item(1, 3))));
        assertEquals(4, a.getStockQuantity());
    }

    @Test
    void unknownCustomerIsRejectedBeforeTouchingProducts() {
        assertThrows(ResourceNotFoundException.class, () -> service.create(request(99, new CreateOrderRequest.Item(1, 1))));
        verifyNoInteractions(products);
        verify(orders, never()).save(any());
    }

    @Test
    void unknownProductIsRejected() {
        when(products.findByIdForUpdate(55)).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> service.create(request(1, new CreateOrderRequest.Item(55, 1))));
        verify(orders, never()).save(any());
    }

    @Test
    void inactiveProductIsRejectedAndStockUntouched() {
        Product p = product(1, "Old", "10.00", 10, false);
        IllegalArgumentException e = assertThrows(IllegalArgumentException.class,
                () -> service.create(request(1, new CreateOrderRequest.Item(1, 1))));
        assertTrue(e.getMessage().contains("inactive"));
        assertEquals(10, p.getStockQuantity());
        verify(orders, never()).save(any());
    }

    @Test
    void insufficientStockIsRejectedAndStockUntouched() {
        Product p = product(1, "Keyboard", "100.00", 2, true);
        IllegalArgumentException e = assertThrows(IllegalArgumentException.class,
                () -> service.create(request(1, new CreateOrderRequest.Item(1, 3))));
        assertTrue(e.getMessage().contains("Insufficient stock"));
        assertEquals(2, p.getStockQuantity());
        verify(orders, never()).save(any());
    }

    @Test
    void zeroAndNegativeQuantitiesAreRejectedByTheServiceToo() {
        product(1, "Keyboard", "100.00", 10, true);
        assertThrows(IllegalArgumentException.class, () -> service.create(request(1, new CreateOrderRequest.Item(1, 0))));
        assertThrows(IllegalArgumentException.class, () -> service.create(request(1, new CreateOrderRequest.Item(1, -2))));
    }

    @Test
    void overflowingDuplicateQuantitiesCannotIncreaseStock() {
        Product p = product(1, "Keyboard", "100.00", 10, true);
        assertThrows(IllegalArgumentException.class, () -> service.create(
                request(1, new CreateOrderRequest.Item(1, Integer.MAX_VALUE), new CreateOrderRequest.Item(1, 1))));
        assertEquals(10, p.getStockQuantity());
    }

    // ---- status updates -------------------------------------------------------------------

    private SalesOrder existingOrder(String status, Product p, int qty) {
        SalesOrder o = new SalesOrder();
        o.setOrderId(7L);
        o.setCustomer(customer);
        o.setStatus(status);
        o.setOrderDate(LocalDateTime.now());
        o.setSubtotal(new BigDecimal("100.00"));
        o.setTaxAmount(new BigDecimal("18.00"));
        o.setGrandTotal(new BigDecimal("118.00"));
        OrderItem i = new OrderItem();
        i.setSalesOrder(o); i.setProduct(p); i.setQuantity(qty);
        i.setUnitPrice(new BigDecimal("100.00")); i.setLineTotal(new BigDecimal("100.00"));
        o.getItems().add(i);
        when(orders.findByIdForUpdate(7L)).thenReturn(Optional.of(o));
        return o;
    }

    @Test
    void statusUpdateChangesStatusAndAppendsHistoryWithNote() {
        existingOrder("PLACED", product(1, "Keyboard", "100.00", 8, true), 2);
        OrderResponse r = service.updateStatus(7L, "PROCESSING", "Packed");
        assertEquals("PROCESSING", r.status());
        assertEquals(1, r.statusHistory().size());
        assertEquals("Packed", r.statusHistory().get(0).note());
    }

    @Test
    void cancellationRestoresStock() {
        Product p = product(1, "Keyboard", "100.00", 8, true);
        existingOrder("PLACED", p, 2);
        OrderResponse r = service.updateStatus(7L, "CANCELLED", "Customer request");
        assertEquals("CANCELLED", r.status());
        assertEquals(10, p.getStockQuantity());
    }

    @Test
    void nonCancelStatusChangesDoNotTouchStock() {
        Product p = product(1, "Keyboard", "100.00", 8, true);
        existingOrder("PLACED", p, 2);
        service.updateStatus(7L, "SHIPPED", null);
        assertEquals(8, p.getStockQuantity());
    }

    @Test
    void cancelledOrderCannotBeCancelledAgainSoStockIsRestoredOnlyOnce() {
        Product p = product(1, "Keyboard", "100.00", 8, true);
        existingOrder("PLACED", p, 2);
        service.updateStatus(7L, "CANCELLED", null);
        assertThrows(IllegalArgumentException.class, () -> service.updateStatus(7L, "CANCELLED", null));
        assertEquals(10, p.getStockQuantity());
    }

    @Test
    void deliveredOrderCannotBeChanged() {
        existingOrder("DELIVERED", product(1, "Keyboard", "100.00", 8, true), 2);
        assertThrows(IllegalArgumentException.class, () -> service.updateStatus(7L, "CANCELLED", null));
    }

    @Test
    void invalidAndNullStatusAreRejected() {
        existingOrder("PLACED", product(1, "Keyboard", "100.00", 8, true), 2);
        assertThrows(IllegalArgumentException.class, () -> service.updateStatus(7L, "FLYING", null));
        assertThrows(IllegalArgumentException.class, () -> service.updateStatus(7L, null, null));
    }

    @Test
    void unknownOrderIsNotFound() {
        when(orders.findByIdForUpdate(404L)).thenReturn(Optional.empty());
        when(orders.findDetailedById(404L)).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> service.updateStatus(404L, "SHIPPED", null));
        assertThrows(ResourceNotFoundException.class, () -> service.one(404L));
    }

    @Test
    void statusChangeAsksPaymentServiceToSettlePayments() {
        SalesOrder o = existingOrder("PLACED", product(1, "Keyboard", "100.00", 8, true), 2);
        service.updateStatus(7L, "CANCELLED", null);
        verify(paymentService).applyOrderStatusChange(o, "CANCELLED");
    }

    @Test
    void taxRateIsExposed() {
        assertEquals(0, new BigDecimal("0.18").compareTo(service.getTaxRate()));
    }
}
