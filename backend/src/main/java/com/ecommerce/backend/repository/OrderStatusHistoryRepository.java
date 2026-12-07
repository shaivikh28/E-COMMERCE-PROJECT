package com.ecommerce.backend.repository;
import com.ecommerce.backend.entity.OrderStatusHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface OrderStatusHistoryRepository extends JpaRepository<OrderStatusHistory,Long> { List<OrderStatusHistory> findBySalesOrderOrderByChangedAtAsc(com.ecommerce.backend.entity.SalesOrder order); }
