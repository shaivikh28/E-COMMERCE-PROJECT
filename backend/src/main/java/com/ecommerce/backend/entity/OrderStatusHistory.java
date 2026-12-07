package com.ecommerce.backend.entity;
import jakarta.persistence.*;
import java.time.LocalDateTime;
@Entity @Table(name="OrderStatusHistory")
public class OrderStatusHistory {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long historyId;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="orderId",nullable=false) private SalesOrder salesOrder;
 @Column(nullable=false,length=30) private String status;
 @Column(length=500) private String note;
 @Column(nullable=false) private LocalDateTime changedAt;
 public Long getHistoryId(){return historyId;} public void setHistoryId(Long v){historyId=v;}
 public SalesOrder getSalesOrder(){return salesOrder;} public void setSalesOrder(SalesOrder v){salesOrder=v;}
 public String getStatus(){return status;} public void setStatus(String v){status=v;}
 public String getNote(){return note;} public void setNote(String v){note=v;}
 public LocalDateTime getChangedAt(){return changedAt;} public void setChangedAt(LocalDateTime v){changedAt=v;}
}
