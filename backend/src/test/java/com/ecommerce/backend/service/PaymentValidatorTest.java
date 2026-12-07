package com.ecommerce.backend.service;

import org.junit.jupiter.api.Test;

import java.time.YearMonth;

import static org.junit.jupiter.api.Assertions.*;

class PaymentValidatorTest {

    private static final YearMonth NOW = YearMonth.of(2026, 12);

    @Test
    void luhnAcceptsRealTestCardsAndRejectsOthers() {
        assertTrue(PaymentValidator.luhn("4111111111111111"));
        assertTrue(PaymentValidator.luhn("4000000000000002"));
        assertTrue(PaymentValidator.luhn("5555555555554444"));
        assertFalse(PaymentValidator.luhn("4111111111111112"));
        assertFalse(PaymentValidator.luhn("abcd"));
        assertFalse(PaymentValidator.luhn(""));
    }

    @Test
    void methodIsNormalisedAndRestricted() {
        assertEquals("UPI", PaymentValidator.requireMethod(" upi "));
        assertEquals("COD", PaymentValidator.requireMethod("cod"));
        assertThrows(IllegalArgumentException.class, () -> PaymentValidator.requireMethod("BITCOIN"));
        assertThrows(IllegalArgumentException.class, () -> PaymentValidator.requireMethod(null));
    }

    @Test
    void upiIdFormat() {
        assertTrue(PaymentValidator.validUpi("success@upi"));
        assertTrue(PaymentValidator.validUpi(" Asha.Rao-1@okbank "));
        assertFalse(PaymentValidator.validUpi("noatsign"));
        assertFalse(PaymentValidator.validUpi("@upi"));
        assertFalse(PaymentValidator.validUpi("a@b"));
        assertFalse(PaymentValidator.validUpi(null));
    }

    @Test
    void validCardPasses_andSpacesAndDashesAreIgnored() {
        assertDoesNotThrow(() -> PaymentValidator.validateCard("4111 1111 1111 1111", "Asha Rao", "12/26", "123", NOW));
        assertDoesNotThrow(() -> PaymentValidator.validateCard("4111-1111-1111-1111", "Asha Rao", "01/30", "1234", NOW));
        assertEquals("4111111111111111", PaymentValidator.digitsOnly("4111 1111-1111 1111"));
        assertEquals("1111", PaymentValidator.last4("4111111111111111"));
    }

    @Test
    void invalidCardFieldsAreRejectedWithClearMessages() {
        IllegalArgumentException number = assertThrows(IllegalArgumentException.class,
                () -> PaymentValidator.validateCard("4111111111111112", "Asha Rao", "12/30", "123", NOW));
        assertTrue(number.getMessage().contains("card number"));
        assertTrue(assertThrows(IllegalArgumentException.class, () -> PaymentValidator.validateCard("4111111111111111", "A", "12/30", "123", NOW)).getMessage().contains("holder"));
        assertTrue(assertThrows(IllegalArgumentException.class, () -> PaymentValidator.validateCard("4111111111111111", "Asha Rao", "13/30", "123", NOW)).getMessage().contains("MM/YY"));
        assertTrue(assertThrows(IllegalArgumentException.class, () -> PaymentValidator.validateCard("4111111111111111", "Asha Rao", "1230", "123", NOW)).getMessage().contains("MM/YY"));
        assertTrue(assertThrows(IllegalArgumentException.class, () -> PaymentValidator.validateCard("4111111111111111", "Asha Rao", "11/26", "123", NOW)).getMessage().contains("expired"));
        assertTrue(assertThrows(IllegalArgumentException.class, () -> PaymentValidator.validateCard("4111111111111111", "Asha Rao", "12/30", "12", NOW)).getMessage().contains("CVV"));
        assertTrue(assertThrows(IllegalArgumentException.class, () -> PaymentValidator.validateCard(null, null, null, null, NOW)).getMessage().contains("card number"));
    }

    @Test
    void currentMonthIsNotExpired() {
        assertDoesNotThrow(() -> PaymentValidator.validateCard("4111111111111111", "Asha Rao", "12/26", "123", NOW));
    }
}
