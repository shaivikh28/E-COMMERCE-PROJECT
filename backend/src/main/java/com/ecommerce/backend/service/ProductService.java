package com.ecommerce.backend.service;

import com.ecommerce.backend.entity.Category;
import com.ecommerce.backend.entity.Product;
import com.ecommerce.backend.exception.ResourceNotFoundException;
import com.ecommerce.backend.repository.CategoryRepository;
import com.ecommerce.backend.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;

    public ProductService(ProductRepository productRepository, CategoryRepository categoryRepository) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
    }

    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    /** Blank search returns every product. */
    public List<Product> search(String q) {
        if (q == null || q.isBlank()) {
            return productRepository.findAll();
        }
        return productRepository.search(q.trim());
    }

    public Product getProduct(Integer id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
    }

    @Transactional
    public Product create(Product product) {
        product.setProductId(null);
        product.setCategory(resolveCategory(product));
        return productRepository.saveAndFlush(product);
    }

    @Transactional
    public Product update(Integer id, Product product) {
        getProduct(id);
        product.setProductId(id);
        product.setCategory(resolveCategory(product));
        return productRepository.saveAndFlush(product);
    }

    @Transactional
    public void delete(Integer id) {
        getProduct(id);
        productRepository.deleteById(id);
        productRepository.flush();
    }

    private Category resolveCategory(Product product) {
        if (product.getCategory() == null || product.getCategory().getCategoryId() == null) {
            throw new IllegalArgumentException("Category is required");
        }
        Integer categoryId = product.getCategory().getCategoryId();
        return categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + categoryId));
    }
}
