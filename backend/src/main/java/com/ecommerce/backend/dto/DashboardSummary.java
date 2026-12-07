package com.ecommerce.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public record DashboardSummary(
        long totalCustomers, long totalCategories, long totalProducts, long activeProducts,
        long totalStockUnits, long totalOrders, BigDecimal totalRevenue,
        Map<String, Long> ordersByStatus, List<LowStock> lowStockProducts, List<RecentOrder> recentOrders) {

    public record LowStock(Integer productId, String productName, String sku, Integer stockQuantity) {}

    public record RecentOrder(Long orderId, String customerName, String status, BigDecimal grandTotal, LocalDateTime orderDate) {}
}
