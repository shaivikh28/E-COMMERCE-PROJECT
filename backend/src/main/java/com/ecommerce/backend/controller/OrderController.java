package com.ecommerce.backend.controller;

import com.ecommerce.backend.dto.CreateOrderRequest;
import com.ecommerce.backend.dto.OrderResponse;
import com.ecommerce.backend.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@CrossOrigin(origins = {"http://localhost:4200", "https://e-commerce-project-gamma-ten.vercel.app"})
@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService service;

    public OrderController(OrderService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse create(@Valid @RequestBody CreateOrderRequest request) {
        return service.create(request);
    }

    @GetMapping
    public List<OrderResponse> all() {
        return service.all();
    }

    /** Lets the UI show the same tax rate the server applies (orders.tax-rate). Declared before /{id}. */
    @GetMapping("/tax-rate")
    public Map<String, BigDecimal> taxRate() {
        return Map.of("taxRate", service.getTaxRate());
    }

    @GetMapping("/{id}")
    public OrderResponse one(@PathVariable Long id) {
        return service.one(id);
    }

    @PatchMapping("/{id}/status")
    public OrderResponse status(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return service.updateStatus(id, body.get("status"), body.get("note"));
    }
}
