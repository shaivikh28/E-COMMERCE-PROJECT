package com.ecommerce.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentResponse(Long paymentId, Long orderId, String method, BigDecimal amount, String status,
                              String reference, String message, LocalDateTime createdAt) {
}
