package com.ecommerce.backend.service;

import java.time.YearMonth;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Pure payment rules (no Spring dependency). Used by the simulated gateway.
 * Test-mode conventions, like real gateways' test cards:
 *   card 4111 1111 1111 1111 succeeds, card 4000 0000 0000 0002 is declined,
 *   UPI success@upi succeeds, UPI fail@upi is declined.
 */
public final class PaymentValidator {

    public static final String UNPAID = "UNPAID";
    public static final String PENDING = "PENDING";
    public static final String PAID = "PAID";
    public static final String FAILED = "FAILED";
    public static final String REFUNDED = "REFUNDED";

    public static final Set<String> METHODS = Set.of("UPI", "CARD", "COD");
    public static final String DECLINED_TEST_CARD = "4000000000000002";
    public static final String DECLINED_TEST_UPI = "fail@upi";

    private static final Pattern UPI = Pattern.compile("^[a-z0-9._-]{2,}@[a-z]{2,}$");
    private static final Pattern EXPIRY = Pattern.compile("^(0[1-9]|1[0-2])/(\\d{2})$");
    private static final Pattern CVV = Pattern.compile("^\\d{3,4}$");

    private PaymentValidator() {
    }

    /** Returns the method in upper case, or throws IllegalArgumentException (HTTP 400). */
    public static String requireMethod(String method) {
        String m = method == null ? "" : method.trim().toUpperCase();
        if (!METHODS.contains(m)) {
            throw new IllegalArgumentException("Payment method must be UPI, CARD or COD");
        }
        return m;
    }

    public static String digitsOnly(String s) {
        return s == null ? "" : s.replaceAll("[\\s-]", "");
    }

    /** Luhn checksum used by all card numbers. */
    public static boolean luhn(String digits) {
        if (digits == null || digits.isEmpty() || !digits.chars().allMatch(Character::isDigit)) {
            return false;
        }
        int sum = 0;
        boolean dbl = false;
        for (int i = digits.length() - 1; i >= 0; i--) {
            int d = digits.charAt(i) - '0';
            if (dbl) {
                d *= 2;
                if (d > 9) d -= 9;
            }
            sum += d;
            dbl = !dbl;
        }
        return sum % 10 == 0;
    }

    public static boolean validUpi(String upiId) {
        return upiId != null && UPI.matcher(upiId.trim().toLowerCase()).matches();
    }

    public static String last4(String digits) {
        return digits.length() <= 4 ? digits : digits.substring(digits.length() - 4);
    }

    /** Throws IllegalArgumentException with a user-friendly message when any card field is invalid. */
    public static void validateCard(String number, String holder, String expiry, String cvv, YearMonth now) {
        String digits = digitsOnly(number);
        if (digits.length() < 13 || digits.length() > 19 || !luhn(digits)) {
            throw new IllegalArgumentException("Enter a valid card number");
        }
        String name = holder == null ? "" : holder.trim();
        if (name.length() < 2 || name.length() > 60) {
            throw new IllegalArgumentException("Enter the card holder name (2 to 60 characters)");
        }
        var m = EXPIRY.matcher(expiry == null ? "" : expiry.trim());
        if (!m.matches()) {
            throw new IllegalArgumentException("Expiry must be in MM/YY format");
        }
        YearMonth exp = YearMonth.of(2000 + Integer.parseInt(m.group(2)), Integer.parseInt(m.group(1)));
        if (exp.isBefore(now)) {
            throw new IllegalArgumentException("The card has expired");
        }
        if (cvv == null || !CVV.matcher(cvv.trim()).matches()) {
            throw new IllegalArgumentException("Enter a valid 3 or 4 digit CVV");
        }
    }
}
