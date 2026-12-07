package com.ecommerce.backend.service;

import com.ecommerce.backend.dto.PaymentRequest;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.UUID;

/** Test-mode gateway: no money moves, no card data is kept. See PaymentValidator for the test cards / UPI ids. */
@Component
public class SimulatedPaymentGateway implements PaymentGateway {

    @Override
    public GatewayResult charge(BigDecimal amount, PaymentRequest request, long orderId) {
        String method = PaymentValidator.requireMethod(request.method());
        if (amount == null || amount.signum() <= 0) {
            throw new IllegalArgumentException("Order amount must be greater than 0");
        }
        switch (method) {
            case "COD":
                return new GatewayResult(PaymentValidator.PENDING, "COD-" + orderId,
                        "Cash on delivery selected. Pay when the order is delivered.");
            case "UPI": {
                String upi = request.upiId() == null ? "" : request.upiId().trim().toLowerCase();
                if (!PaymentValidator.validUpi(upi)) {
                    throw new IllegalArgumentException("Enter a valid UPI id, for example name@bank");
                }
                if (PaymentValidator.DECLINED_TEST_UPI.equals(upi)) {
                    return new GatewayResult(PaymentValidator.FAILED, reference("UPI"), "UPI payment declined (test id)");
                }
                return new GatewayResult(PaymentValidator.PAID, reference("UPI"), "Paid by UPI " + upi);
            }
            default: {
                PaymentValidator.validateCard(request.cardNumber(), request.cardHolder(), request.expiry(), request.cvv(), YearMonth.now());
                String digits = PaymentValidator.digitsOnly(request.cardNumber());
                if (PaymentValidator.DECLINED_TEST_CARD.equals(digits)) {
                    return new GatewayResult(PaymentValidator.FAILED, reference("CARD"), "Card declined (test card)");
                }
                return new GatewayResult(PaymentValidator.PAID, reference("CARD"),
                        "Paid by card ending " + PaymentValidator.last4(digits));
            }
        }
    }

    private static String reference(String prefix) {
        return prefix + "-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }
}
