package com.ecommerce.backend.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class OrderStatusRulesTest {

    @Test
    void settableStatusesAreAllowedFromNonTerminalOrders() {
        for (String current : new String[]{"PLACED", "PROCESSING", "SHIPPED"}) {
            for (String next : new String[]{"PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"}) {
                assertDoesNotThrow(() -> OrderStatusRules.validate(current, next, "note"));
            }
        }
    }

    @Test
    void unknownNullAndLowercaseStatusesAreRejected() {
        assertThrows(IllegalArgumentException.class, () -> OrderStatusRules.validate("PLACED", "SHIPPING", null));
        assertThrows(IllegalArgumentException.class, () -> OrderStatusRules.validate("PLACED", null, null));
        assertThrows(IllegalArgumentException.class, () -> OrderStatusRules.validate("PLACED", "", null));
        assertThrows(IllegalArgumentException.class, () -> OrderStatusRules.validate("PLACED", "PLACED", null));
        assertThrows(IllegalArgumentException.class, () -> OrderStatusRules.validate("PLACED", "processing", null));
    }

    @Test
    void deliveredAndCancelledAreTerminal() {
        assertThrows(IllegalArgumentException.class, () -> OrderStatusRules.validate("DELIVERED", "PROCESSING", null));
        assertThrows(IllegalArgumentException.class, () -> OrderStatusRules.validate("CANCELLED", "SHIPPED", null));
        assertTrue(OrderStatusRules.isTerminal("DELIVERED"));
        assertTrue(OrderStatusRules.isTerminal("CANCELLED"));
        assertFalse(OrderStatusRules.isTerminal("SHIPPED"));
    }

    @Test
    void noteLongerThanColumnIsRejected() {
        assertDoesNotThrow(() -> OrderStatusRules.validate("PLACED", "PROCESSING", "x".repeat(500)));
        assertThrows(IllegalArgumentException.class, () -> OrderStatusRules.validate("PLACED", "PROCESSING", "x".repeat(501)));
    }
}
