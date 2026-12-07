package com.ecommerce.backend.service;

import com.ecommerce.backend.entity.Category;
import com.ecommerce.backend.exception.ResourceNotFoundException;
import com.ecommerce.backend.repository.CategoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public CategoryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    public List<Category> getAllCategories() {
        return categoryRepository.findAll();
    }

    public Category getCategory(Integer id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + id));
    }

    @Transactional
    public Category create(Category category) {
        category.setCategoryId(null);
        return categoryRepository.saveAndFlush(category);
    }

    @Transactional
    public Category update(Integer id, Category category) {
        getCategory(id);
        category.setCategoryId(id);
        return categoryRepository.saveAndFlush(category);
    }

    @Transactional
    public void delete(Integer id) {
        getCategory(id);
        categoryRepository.deleteById(id);
        categoryRepository.flush();
    }
}
