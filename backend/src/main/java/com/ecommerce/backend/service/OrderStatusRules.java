package com.ecommerce.backend.service;

import java.util.Set;

/**
 * Status rules exactly as documented in ORDER-MANAGEMENT-API.md:
 * - settable values: PROCESSING, SHIPPED, DELIVERED, CANCELLED
 * - new orders start at PLACED
 * - DELIVERED and CANCELLED are terminal (no further change)
 * No additional ordering rule (e.g. forbidding SHIPPED -> PROCESSING) is enforced because none
 * is documented; see BUGS-AND-FIXES.md "Open business-rule questions".
 */
public final class OrderStatusRules {

    public static final String PLACED = "PLACED";
    public static final String CANCELLED = "CANCELLED";
    public static final String DELIVERED = "DELIVERED";
    public static final Set<String> SETTABLE = Set.of("PROCESSING", "SHIPPED", DELIVERED, CANCELLED);
    public static final int MAX_NOTE_LENGTH = 500;

    private OrderStatusRules() {
    }

    public static boolean isTerminal(String status) {
        return DELIVERED.equals(status) || CANCELLED.equals(status);
    }

    /** Throws IllegalArgumentException (HTTP 400) when the requested change is not allowed. */
    public static void validate(String current, String requested, String note) {
        if (requested == null || !SETTABLE.contains(requested)) {
            throw new IllegalArgumentException("Status must be PROCESSING, SHIPPED, DELIVERED or CANCELLED");
        }
        if (note != null && note.length() > MAX_NOTE_LENGTH) {
            throw new IllegalArgumentException("Note must be at most " + MAX_NOTE_LENGTH + " characters.");
        }
        if (isTerminal(current)) {
            throw new IllegalArgumentException("A completed or cancelled order cannot be changed");
        }
    }
}
