package com.ecommerce.backend.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collection;
import java.util.SortedMap;
import java.util.TreeMap;
import java.util.function.Function;

/**
 * Pure calculation helpers for Order Management (no Spring dependency).
 * All money values use scale 2 and HALF_UP rounding, matching the DECIMAL(12,2) columns.
 */
public final class OrderCalculator {

    private OrderCalculator() {
    }

    public static BigDecimal lineTotal(BigDecimal unitPrice, int quantity) {
        return unitPrice.multiply(BigDecimal.valueOf(quantity)).setScale(2, RoundingMode.HALF_UP);
    }

    public static BigDecimal tax(BigDecimal subtotal, BigDecimal taxRate) {
        return subtotal.multiply(taxRate).setScale(2, RoundingMode.HALF_UP);
    }

    public static BigDecimal grandTotal(BigDecimal subtotal, BigDecimal tax) {
        return subtotal.add(tax).setScale(2, RoundingMode.HALF_UP);
    }

    /**
     * Merges repeated product IDs by summing their quantities.
     * The result is sorted by product ID so that product rows are always locked in the
     * same order by every transaction (prevents lock-order deadlocks between two orders
     * that contain the same products in a different order).
     * Integer overflow is rejected instead of silently wrapping to a negative quantity.
     */
    public static <T> SortedMap<Integer, Integer> consolidate(Collection<T> items,
                                                               Function<T, Integer> productId,
                                                               Function<T, Integer> quantity) {
        SortedMap<Integer, Integer> merged = new TreeMap<>();
        for (T item : items) {
            if (item == null) {
                throw new IllegalArgumentException("Order items must not contain empty entries.");
            }
            Integer id = productId.apply(item);
            Integer qty = quantity.apply(item);
            if (id == null || qty == null || qty < 1) {
                throw new IllegalArgumentException("Every item needs a product and a quantity of at least 1.");
            }
            try {
                merged.merge(id, qty, Math::addExact);
            } catch (ArithmeticException overflow) {
                throw new IllegalArgumentException("Quantity is too large for product " + id + ".");
            }
        }
        return merged;
    }
}
