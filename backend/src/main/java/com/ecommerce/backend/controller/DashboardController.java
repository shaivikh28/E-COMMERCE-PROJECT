package com.ecommerce.backend.controller;

import com.ecommerce.backend.dto.DashboardSummary;
import com.ecommerce.backend.service.DashboardService;
import org.springframework.web.bind.annotation.*;

@CrossOrigin(origins = {"http://localhost:4200", "https://e-commerce-project-gamma-ten.vercel.app"})
@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService service;

    public DashboardController(DashboardService service) {
        this.service = service;
    }

    @GetMapping
    public DashboardSummary summary() {
        return service.summary();
    }
}
