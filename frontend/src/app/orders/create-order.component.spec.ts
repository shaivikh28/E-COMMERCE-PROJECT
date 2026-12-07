import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CreateOrderComponent } from './create-order.component';
import { OrderService, Customer, Product } from './order.service';

const customers: Customer[] = [{ customerId: 1, fullName: 'Asha Rao', customerCode: 'C001' }];
const products: Product[] = [
  { productId: 1, sku: 'K1', productName: 'Keyboard', unitPrice: 100, stockQuantity: 10, active: true },
  { productId: 2, sku: 'M1', productName: 'Mouse', unitPrice: 49.99, stockQuantity: 5, active: true },
  { productId: 3, sku: 'O1', productName: 'Retired', unitPrice: 10, stockQuantity: 9, active: false },
  { productId: 4, sku: 'Z1', productName: 'SoldOut', unitPrice: 10, stockQuantity: 0, active: true }
];

function setup(overrides: Partial<Record<keyof OrderService, unknown>> = {}) {
  const api = {
    customers: vi.fn().mockReturnValue(of(customers)),
    products: vi.fn().mockReturnValue(of(products)),
    taxRate: vi.fn().mockReturnValue(of({ taxRate: 0.18 })),
    create: vi.fn().mockReturnValue(of({ orderId: 42 })),
    ...overrides
  };
  TestBed.configureTestingModule({
    imports: [CreateOrderComponent],
    providers: [provideRouter([]), { provide: OrderService, useValue: api }]
  });
  const fixture = TestBed.createComponent(CreateOrderComponent);
  const router = TestBed.inject(Router);
  const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
  fixture.detectChanges();
  return { fixture, cmp: fixture.componentInstance, api, navigate, el: fixture.nativeElement as HTMLElement };
}

describe('CreateOrderComponent', () => {
  it('loads real customers and only active, in-stock products into the dropdowns', async () => {
    const { fixture, el, cmp } = setup();
    await fixture.whenStable(); fixture.detectChanges();
    expect(cmp.loading).toBe(false);
    expect(el.textContent).toContain('Asha Rao (C001)');
    expect(el.textContent).toContain('Keyboard');
    expect(el.textContent).toContain('stock 10');
    expect(el.textContent).not.toContain('Retired');
    expect(el.textContent).not.toContain('SoldOut');
  });

  it('shows the backend tax rate in the label instead of a hardcoded percentage', async () => {
    const { fixture, el } = setup({ taxRate: vi.fn().mockReturnValue(of({ taxRate: 0.05 })) });
    await fixture.whenStable(); fixture.detectChanges();
    expect(el.textContent).toContain('Tax (5%)');
    expect(el.textContent).not.toContain('18%');
  });

  it('adds items and updates subtotal, tax and grand total', () => {
    const { cmp } = setup();
    cmp.productId = 1; cmp.quantity = 2; cmp.addItem();
    cmp.productId = 2; cmp.quantity = 1; cmp.addItem();
    expect(cmp.items.length).toBe(2);
    expect(cmp.subtotal).toBe(249.99);
    expect(cmp.tax).toBe(45);
    expect(cmp.total).toBe(294.99);
  });

  it('merges the same product added twice and checks combined stock', () => {
    const { cmp } = setup();
    cmp.productId = 2; cmp.quantity = 3; cmp.addItem();
    cmp.productId = 2; cmp.quantity = 2; cmp.addItem();
    expect(cmp.items.length).toBe(1);
    expect(cmp.items[0].quantity).toBe(5);
    cmp.productId = 2; cmp.quantity = 1; cmp.addItem();
    expect(cmp.error).toContain('Only 0');
    expect(cmp.items[0].quantity).toBe(5);
  });

  it('rejects zero, negative, fractional, empty and over-stock quantities', () => {
    const { cmp } = setup();
    for (const q of [0, -1, 1.5, null, 11]) {
      cmp.productId = 1; cmp.quantity = q as number | null; cmp.addItem();
      expect(cmp.items.length).toBe(0);
      expect(cmp.error).not.toBe('');
    }
  });

  it('requires a product to be selected', () => {
    const { cmp } = setup();
    cmp.productId = null; cmp.addItem();
    expect(cmp.error).toBe('Select a product.');
  });

  it('removes an item and recalculates', () => {
    const { cmp } = setup();
    cmp.productId = 1; cmp.quantity = 1; cmp.addItem();
    cmp.productId = 2; cmp.quantity = 1; cmp.addItem();
    cmp.remove(0);
    expect(cmp.items.map(i => i.product.productId)).toEqual([2]);
    expect(cmp.subtotal).toBe(49.99);
  });

  it('does not submit an empty order or one without a customer', () => {
    const { cmp, api } = setup();
    cmp.customerId = 1; cmp.submit();
    expect(cmp.error).toContain('at least one product');
    cmp.productId = 1; cmp.quantity = 1; cmp.addItem();
    cmp.customerId = null; cmp.submit();
    expect(api.create).not.toHaveBeenCalled();
  });

  it('sends the correct API request and navigates to the created order', () => {
    const { cmp, api, navigate } = setup();
    cmp.customerId = 1;
    cmp.productId = 1; cmp.quantity = 2; cmp.addItem();
    cmp.productId = 2; cmp.quantity = 1; cmp.addItem();
    cmp.submit();
    expect(api.create).toHaveBeenCalledWith({ customerId: 1, items: [{ productId: 1, quantity: 2 }, { productId: 2, quantity: 1 }] });
    expect(navigate).toHaveBeenCalledWith(['/orders', 42]);
  });

  it('shows the backend error (e.g. insufficient stock), stays on the page and refreshes products', () => {
    const create = vi.fn().mockReturnValue(throwError(() => ({ error: { error: 'Insufficient stock for Mouse. Available: 1' } })));
    const { cmp, api, navigate } = setup({ create });
    cmp.customerId = 1; cmp.productId = 2; cmp.quantity = 1; cmp.addItem();
    cmp.submit();
    expect(cmp.error).toBe('Insufficient stock for Mouse. Available: 1');
    expect(cmp.saving).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
    expect(api.products).toHaveBeenCalledTimes(2);
  });

  it('reports load failures for customers and products', async () => {
    const { fixture, cmp } = setup({ customers: vi.fn().mockReturnValue(throwError(() => new Error('x'))) });
    await fixture.whenStable();
    expect(cmp.loadError).toContain('Could not load customers');
    expect(cmp.loading).toBe(false);
  });
});
