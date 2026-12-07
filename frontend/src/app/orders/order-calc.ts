/**
 * Pure order-calculation helpers (no Angular dependency).
 * Money is computed in whole paise (integers) and rounded HALF_UP, mirroring the backend's
 * BigDecimal scale-2 / HALF_UP arithmetic so the preview matches the saved order.
 */
export interface PricedLine { unitPrice: number; quantity: number; }
export interface Totals { subtotal: number; tax: number; total: number; }

const toPaise = (rupees: number): number => Math.round(rupees * 100);

export function lineTotal(unitPrice: number, quantity: number): number {
  return (toPaise(unitPrice) * quantity) / 100;
}

/** taxRate is a fraction (0.18 = 18%). A null rate (not loaded yet) yields zero tax. */
export function calcTotals(lines: PricedLine[], taxRate: number | null): Totals {
  const subtotalPaise = lines.reduce((sum, l) => sum + toPaise(l.unitPrice) * l.quantity, 0);
  const taxPaise = taxRate === null ? 0 : Math.round(subtotalPaise * taxRate + 1e-9);
  return {
    subtotal: subtotalPaise / 100,
    tax: taxPaise / 100,
    total: (subtotalPaise + taxPaise) / 100,
  };
}

/** Returns an error message, or null when the quantity may be added. */
export function validateQuantity(quantity: unknown, availableToAdd: number, productName: string): string | null {
  if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1) {
    return 'Quantity must be a whole number of at least 1.';
  }
  if (quantity > availableToAdd) {
    return `Only ${availableToAdd} more unit(s) of ${productName} can be added.`;
  }
  return null;
}
