import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { DashboardComponent } from './dashboard.component';
import { DashboardService, DashboardSummary } from '../services/dashboard';

const summary: DashboardSummary = {
  totalCustomers: 4, totalCategories: 3, totalProducts: 12, activeProducts: 10, totalStockUnits: 250, totalOrders: 8, totalRevenue: 12345.5,
  ordersByStatus: { PLACED: 2, PROCESSING: 1, SHIPPED: 1, DELIVERED: 3, CANCELLED: 1 },
  lowStockProducts: [{ productId: 9, productName: 'USB Cable', sku: 'USB-1', stockQuantity: 2 }],
  recentOrders: [{ orderId: 8, customerName: 'Asha Rao', status: 'PLACED', grandTotal: 118, orderDate: '2026-12-01T10:00:00' }]
};

async function render(result: unknown) {
  await TestBed.configureTestingModule({ imports: [DashboardComponent], providers: [provideRouter([]), { provide: DashboardService, useValue: { getSummary: () => result } }] }).compileComponents();
  const fixture = TestBed.createComponent(DashboardComponent);
  fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges();
  return { cmp: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
}

describe('DashboardComponent', () => {
  it('shows the summary cards, low-stock alert and recent orders from the API', async () => {
    const { el } = await render(of(summary));
    const text = el.textContent as string;
    expect(text).toContain('12,345.50');
    expect(text).toContain('250');
    expect(text).toContain('USB Cable');
    expect(text).toContain('2 left');
    expect(text).toContain('Order #8');
    expect(el.querySelectorAll('.stat').length).toBe(6);
  });

  it('computes the status bar percentages', async () => {
    const { cmp } = await render(of(summary));
    expect(cmp.percent(3)).toBe(38);
    expect(cmp.percent(0)).toBe(0);
  });

  it('shows an error when the backend is unreachable', async () => {
    const { el } = await render(throwError(() => ({ status: 0 })));
    expect(el.textContent).toContain('Could not load the dashboard');
  });

  it('renders with zero orders, zero products and empty / missing arrays', async () => {
    const empty = { totalCustomers: 0, totalCategories: 0, totalProducts: 0, activeProducts: 0, totalStockUnits: 0, totalOrders: 0, totalRevenue: 0,
      ordersByStatus: {}, lowStockProducts: undefined, recentOrders: null } as unknown as DashboardSummary;
    const { cmp, el } = await render(of(empty));
    const text = el.textContent as string;
    expect(cmp.loading).toBe(false);
    expect(text).not.toContain('Loading summary');
    expect(text).toContain('No orders yet');
    expect(text).toContain('All active products have enough stock');
    expect(cmp.percent(0)).toBe(0);
    expect(el.querySelectorAll('.stat').length).toBe(6);
  });

  it('never stays on "Loading summary" when the request fails', async () => {
    const { cmp, el } = await render(throwError(() => new Error('timeout')));
    expect(cmp.loading).toBe(false);
    expect(el.textContent).not.toContain('Loading summary');
  });
});
