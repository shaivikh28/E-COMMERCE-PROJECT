package com.ecommerce.backend.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "SalesOrder")
public class SalesOrder {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long orderId;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customerId", nullable = false)
    private Customer customer;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal subtotal;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal taxAmount;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal grandTotal;
    @Column(nullable = false, length = 30) private String status;
    @Column(nullable = false) private LocalDateTime orderDate;
    @Column(length = 20) private String paymentMethod;
    @Column(length = 20) private String paymentStatus;
    @OneToMany(mappedBy = "salesOrder", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OrderItem> items = new ArrayList<>();
    @OneToMany(mappedBy = "salesOrder", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("changedAt ASC") private List<OrderStatusHistory> statusHistory = new ArrayList<>();
    public Long getOrderId(){return orderId;} public void setOrderId(Long v){orderId=v;}
    public Customer getCustomer(){return customer;} public void setCustomer(Customer v){customer=v;}
    public BigDecimal getSubtotal(){return subtotal;} public void setSubtotal(BigDecimal v){subtotal=v;}
    public BigDecimal getTaxAmount(){return taxAmount;} public void setTaxAmount(BigDecimal v){taxAmount=v;}
    public BigDecimal getGrandTotal(){return grandTotal;} public void setGrandTotal(BigDecimal v){grandTotal=v;}
    public String getStatus(){return status;} public void setStatus(String v){status=v;}
    public LocalDateTime getOrderDate(){return orderDate;} public void setOrderDate(LocalDateTime v){orderDate=v;}
    public String getPaymentMethod(){return paymentMethod;} public void setPaymentMethod(String v){paymentMethod=v;}
    /** Orders created before payments existed have no value in the database: they count as UNPAID. */
    public String getPaymentStatus(){return paymentStatus == null ? "UNPAID" : paymentStatus;} public void setPaymentStatus(String v){paymentStatus=v;}
    public List<OrderItem> getItems(){return items;} public void setItems(List<OrderItem> v){items=v;}
    public List<OrderStatusHistory> getStatusHistory(){return statusHistory;} public void setStatusHistory(List<OrderStatusHistory> v){statusHistory=v;}
}
