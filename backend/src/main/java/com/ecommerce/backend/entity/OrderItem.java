package com.ecommerce.backend.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name="OrderItem")
public class OrderItem {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long orderItemId;
 @ManyToOne(fetch=FetchType.LAZY, optional=false) @JoinColumn(name="orderId",nullable=false) private SalesOrder salesOrder;
 @ManyToOne(fetch=FetchType.LAZY, optional=false) @JoinColumn(name="productId",nullable=false) private Product product;
 @Column(nullable=false) private Integer quantity;
 @Column(nullable=false,precision=12,scale=2) private BigDecimal unitPrice;
 @Column(nullable=false,precision=12,scale=2) private BigDecimal lineTotal;
 public Long getOrderItemId(){return orderItemId;} public void setOrderItemId(Long v){orderItemId=v;}
 public SalesOrder getSalesOrder(){return salesOrder;} public void setSalesOrder(SalesOrder v){salesOrder=v;}
 public Product getProduct(){return product;} public void setProduct(Product v){product=v;}
 public Integer getQuantity(){return quantity;} public void setQuantity(Integer v){quantity=v;}
 public BigDecimal getUnitPrice(){return unitPrice;} public void setUnitPrice(BigDecimal v){unitPrice=v;}
 public BigDecimal getLineTotal(){return lineTotal;} public void setLineTotal(BigDecimal v){lineTotal=v;}
}
