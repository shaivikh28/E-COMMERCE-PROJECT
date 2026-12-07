package com.ecommerce.backend.repository;

import com.ecommerce.backend.entity.SalesOrder;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface SalesOrderRepository extends JpaRepository<SalesOrder, Long> {

    @Query("select distinct o from SalesOrder o join fetch o.customer left join fetch o.items i left join fetch i.product where o.orderId=:id")
    Optional<SalesOrder> findDetailedById(@Param("id") Long id);

    /** Orders list: one query for orders + customer + items + products (no N+1). Newest first. */
    @Query("select distinct o from SalesOrder o join fetch o.customer left join fetch o.items i left join fetch i.product "
            + "order by o.orderDate desc, o.orderId desc")
    List<SalesOrder> findAllDetailed();

    /** Second query that loads the status history of the orders above into the same session (avoids two bag fetches). */
    @Query("select distinct o from SalesOrder o left join fetch o.statusHistory where o in :orders")
    List<SalesOrder> fetchHistories(@Param("orders") List<SalesOrder> orders);

    /** Dashboard: orders with their customer only. */
    @Query("select o from SalesOrder o join fetch o.customer")
    List<SalesOrder> findAllWithCustomer();

    /** Row lock used by status updates / cancellation so the same order cannot be changed twice concurrently. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from SalesOrder o where o.orderId=:id")
    Optional<SalesOrder> findByIdForUpdate(@Param("id") Long id);
}
