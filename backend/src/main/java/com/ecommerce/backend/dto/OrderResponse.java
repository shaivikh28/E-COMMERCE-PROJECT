package com.ecommerce.backend.dto;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
public record OrderResponse(Long orderId,Integer customerId,String customerName,LocalDateTime orderDate,String status,BigDecimal subtotal,BigDecimal taxAmount,BigDecimal grandTotal,List<Item> items,List<History> statusHistory,String paymentMethod,String paymentStatus) {
 public record Item(Integer productId,String sku,String productName,Integer quantity,BigDecimal unitPrice,BigDecimal lineTotal) {}
 public record History(String status,String note,LocalDateTime changedAt) {}
}
