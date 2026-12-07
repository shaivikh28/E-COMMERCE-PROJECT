import { calcTotals, lineTotal, validateQuantity } from './order-calc';

describe('order-calc', () => {
  it('computes line totals in whole paise', () => {
    expect(lineTotal(99.99, 3)).toBe(299.97);
    expect(lineTotal(0.1, 3)).toBe(0.3);
  });

  it('computes subtotal, 18% tax and grand total identically to the backend (HALF_UP)', () => {
    const t = calcTotals([{ unitPrice: 100, quantity: 2 }, { unitPrice: 49.99, quantity: 1 }], 0.18);
    expect(t.subtotal).toBe(249.99);
    expect(t.tax).toBe(45);
    expect(t.total).toBe(294.99);
  });

  it('rounds exact half-paise tax upwards', () => {
    // subtotal 0.25 * 0.18 = 0.045 -> 0.05 (HALF_UP)
    expect(calcTotals([{ unitPrice: 0.25, quantity: 1 }], 0.18).tax).toBe(0.05);
  });

  it('uses the supplied tax rate and treats a not-yet-loaded rate as zero tax', () => {
    expect(calcTotals([{ unitPrice: 200, quantity: 1 }], 0.05).tax).toBe(10);
    expect(calcTotals([{ unitPrice: 200, quantity: 1 }], null)).toEqual({ subtotal: 200, tax: 0, total: 200 });
  });

  it('returns zeros for an empty order', () => {
    expect(calcTotals([], 0.18)).toEqual({ subtotal: 0, tax: 0, total: 0 });
  });

  it('validates quantity', () => {
    expect(validateQuantity(2, 5, 'Mouse')).toBeNull();
    expect(validateQuantity(0, 5, 'Mouse')).toContain('at least 1');
    expect(validateQuantity(-1, 5, 'Mouse')).toContain('at least 1');
    expect(validateQuantity(1.5, 5, 'Mouse')).toContain('whole number');
    expect(validateQuantity(null, 5, 'Mouse')).toContain('whole number');
    expect(validateQuantity(6, 5, 'Mouse')).toContain('Only 5');
  });
});
