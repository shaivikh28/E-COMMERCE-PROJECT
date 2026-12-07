package com.ecommerce.backend.repository;

import com.ecommerce.backend.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    @Query("select p from Payment p where p.salesOrder.orderId = :orderId order by p.createdAt asc, p.paymentId asc")
    List<Payment> findByOrderId(@Param("orderId") Long orderId);
}
