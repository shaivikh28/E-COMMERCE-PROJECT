package com.ecommerce.backend.dto;

/** Payment details sent by the Angular form. Card number and CVV are validated and then discarded (never stored). */
public record PaymentRequest(String method, String upiId, String cardNumber, String cardHolder, String expiry, String cvv) {
}
