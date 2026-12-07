package com.ecommerce.backend.controller;

import com.ecommerce.backend.dto.PaymentRequest;
import com.ecommerce.backend.dto.PaymentResponse;
import com.ecommerce.backend.service.PaymentService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@CrossOrigin(origins = {"http://localhost:4200", "https://e-commerce-project-gamma-ten.vercel.app"})
@RestController
@RequestMapping("/api/orders/{orderId}/payments")
public class PaymentController {

    private final PaymentService service;

    public PaymentController(PaymentService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentResponse pay(@PathVariable Long orderId, @RequestBody PaymentRequest request) {
        return service.pay(orderId, request);
    }

    @GetMapping
    public List<PaymentResponse> history(@PathVariable Long orderId) {
        return service.history(orderId);
    }
}
