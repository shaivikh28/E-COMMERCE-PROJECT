package com.ecommerce.backend.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/** One payment attempt / refund for an order. Card numbers and CVV are never stored. */
@Entity
@Table(name = "Payment")
public class Payment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long paymentId;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "orderId", nullable = false)
    private SalesOrder salesOrder;
    @Column(nullable = false, length = 20) private String paymentMethod;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal amount;
    @Column(nullable = false, length = 20) private String paymentStatus;
    @Column(length = 60) private String paymentReference;
    @Column(length = 255) private String gatewayMessage;
    @Column(nullable = false) private LocalDateTime createdAt;

    public Long getPaymentId() { return paymentId; } public void setPaymentId(Long v) { paymentId = v; }
    public SalesOrder getSalesOrder() { return salesOrder; } public void setSalesOrder(SalesOrder v) { salesOrder = v; }
    public String getPaymentMethod() { return paymentMethod; } public void setPaymentMethod(String v) { paymentMethod = v; }
    public BigDecimal getAmount() { return amount; } public void setAmount(BigDecimal v) { amount = v; }
    public String getPaymentStatus() { return paymentStatus; } public void setPaymentStatus(String v) { paymentStatus = v; }
    public String getPaymentReference() { return paymentReference; } public void setPaymentReference(String v) { paymentReference = v; }
    public String getGatewayMessage() { return gatewayMessage; } public void setGatewayMessage(String v) { gatewayMessage = v; }
    public LocalDateTime getCreatedAt() { return createdAt; } public void setCreatedAt(LocalDateTime v) { createdAt = v; }
}
