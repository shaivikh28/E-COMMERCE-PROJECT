package com.ecommerce.backend.service;

import com.ecommerce.backend.dto.CreateOrderRequest;
import com.ecommerce.backend.dto.OrderResponse;
import com.ecommerce.backend.entity.*;
import com.ecommerce.backend.exception.ResourceNotFoundException;
import com.ecommerce.backend.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.SortedMap;
import java.util.TreeMap;

@Service
public class OrderService {

    private final SalesOrderRepository orders;
    private final CustomerRepository customers;
    private final ProductRepository products;
    private final PaymentService paymentService;
    private final BigDecimal taxRate;

    public OrderService(SalesOrderRepository orders, CustomerRepository customers, ProductRepository products,
                        PaymentService paymentService, @Value("${orders.tax-rate:0.18}") BigDecimal taxRate) {
        this.orders = orders;
        this.customers = customers;
        this.products = products;
        this.paymentService = paymentService;
        this.taxRate = taxRate;
    }

    public BigDecimal getTaxRate() {
        return taxRate;
    }

    @Transactional
    public OrderResponse create(CreateOrderRequest request) {
        Customer customer = customers.findById(request.customerId())
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + request.customerId()));

        // Sorted by product id => every transaction locks product rows in the same order (no deadlocks).
        SortedMap<Integer, Integer> quantities =
                OrderCalculator.consolidate(request.items(), CreateOrderRequest.Item::productId, CreateOrderRequest.Item::quantity);

        SalesOrder order = new SalesOrder();
        order.setCustomer(customer);
        order.setOrderDate(LocalDateTime.now());
        order.setStatus(OrderStatusRules.PLACED);

        BigDecimal subtotal = BigDecimal.ZERO;
        for (var entry : quantities.entrySet()) {
            Product product = products.findByIdForUpdate(entry.getKey())
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + entry.getKey()));
            int qty = entry.getValue();
            if (!Boolean.TRUE.equals(product.getActive())) {
                throw new IllegalArgumentException("Product is inactive: " + product.getProductName());
            }
            if (product.getStockQuantity() == null || product.getStockQuantity() < qty) {
                throw new IllegalArgumentException("Insufficient stock for " + product.getProductName()
                        + ". Available: " + product.getStockQuantity());
            }
            BigDecimal line = OrderCalculator.lineTotal(product.getUnitPrice(), qty);
            subtotal = subtotal.add(line);

            OrderItem item = new OrderItem();
            item.setSalesOrder(order);
            item.setProduct(product);
            item.setQuantity(qty);
            item.setUnitPrice(product.getUnitPrice());
            item.setLineTotal(line);
            order.getItems().add(item);

            product.setStockQuantity(product.getStockQuantity() - qty);
            products.save(product);
        }

        BigDecimal tax = OrderCalculator.tax(subtotal, taxRate);
        order.setSubtotal(subtotal.setScale(2, java.math.RoundingMode.HALF_UP));
        order.setTaxAmount(tax);
        order.setGrandTotal(OrderCalculator.grandTotal(subtotal, tax));
        addHistory(order, OrderStatusRules.PLACED, "Order created");
        return toResponse(orders.save(order));
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> all() {
        List<SalesOrder> list = orders.findAllDetailed();
        if (!list.isEmpty()) {
            orders.fetchHistories(list);
        }
        return list.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse one(Long id) {
        return toResponse(orders.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + id)));
    }

    @Transactional
    public OrderResponse updateStatus(Long id, String status, String note) {
        // Row lock on the order: two simultaneous cancellations cannot both restore stock.
        SalesOrder order = orders.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + id));
        OrderStatusRules.validate(order.getStatus(), status, note);

        if (OrderStatusRules.CANCELLED.equals(status)) {
            // Lock products in id order and restore stock from the locked rows.
            SortedMap<Integer, Integer> toRestore = new TreeMap<>();
            for (OrderItem item : order.getItems()) {
                toRestore.merge(item.getProduct().getProductId(), item.getQuantity(), Integer::sum);
            }
            for (var entry : toRestore.entrySet()) {
                Product product = products.findByIdForUpdate(entry.getKey())
                        .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + entry.getKey()));
                product.setStockQuantity(product.getStockQuantity() + entry.getValue());
                products.save(product);
            }
        }
        paymentService.applyOrderStatusChange(order, status);
        order.setStatus(status);
        addHistory(order, status, note);
        return toResponse(orders.save(order));
    }

    private void addHistory(SalesOrder order, String status, String note) {
        OrderStatusHistory h = new OrderStatusHistory();
        h.setSalesOrder(order);
        h.setStatus(status);
        h.setNote(note);
        h.setChangedAt(LocalDateTime.now());
        order.getStatusHistory().add(h);
    }

    private OrderResponse toResponse(SalesOrder o) {
        List<OrderResponse.Item> items = o.getItems().stream()
                .map(i -> new OrderResponse.Item(i.getProduct().getProductId(), i.getProduct().getSku(),
                        i.getProduct().getProductName(), i.getQuantity(), i.getUnitPrice(), i.getLineTotal()))
                .toList();
        List<OrderResponse.History> history = o.getStatusHistory().stream()
                .map(h -> new OrderResponse.History(h.getStatus(), h.getNote(), h.getChangedAt()))
                .toList();
        return new OrderResponse(o.getOrderId(), o.getCustomer().getCustomerId(), o.getCustomer().getFullName(),
                o.getOrderDate(), o.getStatus(), o.getSubtotal(), o.getTaxAmount(), o.getGrandTotal(), items, history,
                o.getPaymentMethod(), o.getPaymentStatus());
    }
}
