package com.ecommerce.backend.repository;

import com.ecommerce.backend.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Integer> {

    @Query(value = "SELECT * FROM Product WHERE productId = :id FOR UPDATE", nativeQuery = true)
    Optional<Product> findByIdForUpdate(@Param("id") Integer id);

    /** Case-insensitive search over name, SKU, description and category name. */
    @Query("select p from Product p where lower(p.productName) like lower(concat('%', :q, '%')) "
            + "or lower(p.sku) like lower(concat('%', :q, '%')) "
            + "or lower(coalesce(p.description, '')) like lower(concat('%', :q, '%')) "
            + "or lower(p.category.categoryName) like lower(concat('%', :q, '%'))")
    List<Product> search(@Param("q") String q);
}
