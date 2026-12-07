package com.ecommerce.backend.service;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class OrderCalculatorTest {

    record Line(Integer productId, Integer quantity) {}

    @Test
    void lineTotalMultipliesAndRoundsToTwoDecimals() {
        assertEquals(new BigDecimal("299.97"), OrderCalculator.lineTotal(new BigDecimal("99.99"), 3));
        assertEquals(new BigDecimal("0.03"), OrderCalculator.lineTotal(new BigDecimal("0.005"), 6));
    }

    @Test
    void taxIsRoundedHalfUp() {
        assertEquals(new BigDecimal("45.00"), OrderCalculator.tax(new BigDecimal("249.99"), new BigDecimal("0.18")));
        assertEquals(new BigDecimal("0.01"), OrderCalculator.tax(new BigDecimal("0.05"), new BigDecimal("0.18")));
        assertEquals(new BigDecimal("0.00"), OrderCalculator.tax(new BigDecimal("0.00"), new BigDecimal("0.18")));
    }

    @Test
    void grandTotalIsSubtotalPlusTax() {
        assertEquals(new BigDecimal("294.99"), OrderCalculator.grandTotal(new BigDecimal("249.99"), new BigDecimal("45.00")));
    }

    @Test
    void duplicateProductIdsAreMergedAndSortedByProductId() {
        var merged = OrderCalculator.consolidate(
                List.of(new Line(7, 1), new Line(3, 2), new Line(7, 4)), Line::productId, Line::quantity);
        assertEquals(Map.of(3, 2, 7, 5), merged);
        assertEquals(List.of(3, 7), List.copyOf(merged.keySet()), "keys must be ascending (stable lock order)");
    }

    @Test
    void zeroNegativeNullAndMissingEntriesAreRejected() {
        assertThrows(IllegalArgumentException.class, () -> OrderCalculator.consolidate(List.of(new Line(1, 0)), Line::productId, Line::quantity));
        assertThrows(IllegalArgumentException.class, () -> OrderCalculator.consolidate(List.of(new Line(1, -3)), Line::productId, Line::quantity));
        assertThrows(IllegalArgumentException.class, () -> OrderCalculator.consolidate(List.of(new Line(null, 1)), Line::productId, Line::quantity));
        assertThrows(IllegalArgumentException.class, () -> OrderCalculator.consolidate(java.util.Arrays.asList((Line) null), Line::productId, Line::quantity));
    }

    @Test
    void quantityOverflowIsRejectedInsteadOfWrappingNegative() {
        assertThrows(IllegalArgumentException.class, () -> OrderCalculator.consolidate(
                List.of(new Line(1, Integer.MAX_VALUE), new Line(1, 1)), Line::productId, Line::quantity));
    }
}
