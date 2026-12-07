package com.ecommerce.backend.service;

import com.ecommerce.backend.dto.DashboardSummary;
import com.ecommerce.backend.entity.Product;
import com.ecommerce.backend.entity.SalesOrder;
import com.ecommerce.backend.repository.CategoryRepository;
import com.ecommerce.backend.repository.CustomerRepository;
import com.ecommerce.backend.repository.ProductRepository;
import com.ecommerce.backend.repository.SalesOrderRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class DashboardService {

    private final CustomerRepository customers;
    private final CategoryRepository categories;
    private final ProductRepository products;
    private final SalesOrderRepository orders;
    private final int lowStockThreshold;

    public DashboardService(CustomerRepository customers, CategoryRepository categories, ProductRepository products,
                            SalesOrderRepository orders,
                            @Value("${dashboard.low-stock-threshold:5}") int lowStockThreshold) {
        this.customers = customers;
        this.categories = categories;
        this.products = products;
        this.orders = orders;
        this.lowStockThreshold = lowStockThreshold;
    }

    @Transactional(readOnly = true)
    public DashboardSummary summary() {
        List<Product> allProducts = products.findAll();
        long active = allProducts.stream().filter(p -> Boolean.TRUE.equals(p.getActive())).count();
        long stockUnits = allProducts.stream().mapToLong(p -> p.getStockQuantity() == null ? 0 : p.getStockQuantity()).sum();

        List<DashboardSummary.LowStock> low = allProducts.stream()
                .filter(p -> Boolean.TRUE.equals(p.getActive()) && p.getStockQuantity() != null && p.getStockQuantity() <= lowStockThreshold)
                .sorted(Comparator.comparing(Product::getStockQuantity))
                .limit(10)
                .map(p -> new DashboardSummary.LowStock(p.getProductId(), p.getProductName(), p.getSku(), p.getStockQuantity()))
                .toList();

        List<SalesOrder> allOrders = orders.findAllWithCustomer();
        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (String s : List.of("PLACED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED")) {
            byStatus.put(s, 0L);
        }
        allOrders.forEach(o -> byStatus.merge(o.getStatus(), 1L, Long::sum));

        BigDecimal revenue = allOrders.stream()
                .filter(o -> !OrderStatusRules.CANCELLED.equals(o.getStatus()))
                .map(SalesOrder::getGrandTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<DashboardSummary.RecentOrder> recent = allOrders.stream()
                .sorted(Comparator.comparing(SalesOrder::getOrderDate).reversed())
                .limit(5)
                .map(o -> new DashboardSummary.RecentOrder(o.getOrderId(), o.getCustomer().getFullName(),
                        o.getStatus(), o.getGrandTotal(), o.getOrderDate()))
                .toList();

        return new DashboardSummary(customers.count(), categories.count(), allProducts.size(), active,
                stockUnits, allOrders.size(), revenue, byStatus, low, recent);
    }
}
