package com.ecommerce.backend.service;

import com.ecommerce.backend.dto.PaymentRequest;

import java.math.BigDecimal;

/**
 * Payment provider abstraction. The project ships a simulated test-mode gateway
 * (SimulatedPaymentGateway). To use Razorpay or Stripe, write another implementation of this interface
 * that calls the provider's API with your test key and mark it @Primary; nothing else changes.
 */
public interface PaymentGateway {

    /** status is PAID, FAILED or PENDING (cash on delivery). Invalid input throws IllegalArgumentException. */
    GatewayResult charge(BigDecimal amount, PaymentRequest request, long orderId);

    record GatewayResult(String status, String reference, String message) {
    }
}
