import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NEVER, of, throwError } from 'rxjs';
import { OrderListComponent } from './order-list.component';
import { OrderService, SalesOrder } from './order.service';

const order = (id: number, name: string, total: number, status: string): SalesOrder => ({
  orderId: id, customerId: 1, customerName: name, orderDate: '2026-12-01T10:00:00', status,
  subtotal: total / 1.18, taxAmount: total - total / 1.18, grandTotal: total,
  items: [{ productId: 1, sku: 'S', productName: 'Keyboard', quantity: 1, unitPrice: total, lineTotal: total }],
  statusHistory: []
});

async function render(orders$: unknown) {
  await TestBed.configureTestingModule({
    imports: [OrderListComponent],
    providers: [provideRouter([]), { provide: OrderService, useValue: { orders: () => orders$ } }]
  }).compileComponents();
  const fixture = TestBed.createComponent(OrderListComponent);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('OrderListComponent', () => {
  it('shows id, customer, date, item count, total and status for each order from the API', async () => {
    const el = await render(of([order(5, 'Asha Rao', 1180, 'PLACED'), order(6, 'Ravi K', 59, 'SHIPPED')]));
    const rows = el.querySelectorAll('tbody tr');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('#5');
    expect(rows[0].textContent).toContain('Asha Rao');
    expect(rows[0].textContent).toContain('1,180.00');
    expect(rows[0].textContent).toContain('PLACED');
    expect(rows[1].textContent).toContain('SHIPPED');
    expect(rows[0].querySelector('a')?.getAttribute('href')).toBe('/orders/5');
  });

  it('shows the empty state when there are no orders', async () => {
    const el = await render(of([]));
    expect(el.textContent).toContain('No orders yet');
  });

  it('shows the backend error message when the request fails', async () => {
    const el = await render(throwError(() => ({ error: { error: 'Database unavailable' } })));
    expect(el.textContent).toContain('Database unavailable');
    expect(el.textContent).not.toContain('No orders yet');
  });

  it('shows a fallback error when the backend is unreachable', async () => {
    const el = await render(throwError(() => ({ status: 0 })));
    expect(el.textContent).toContain('Could not load orders');
  });

  it('shows a loading message (not the empty state) while waiting', async () => {
    const el = await render(NEVER);
    expect(el.textContent).toContain('Loading orders');
    expect(el.textContent).not.toContain('No orders yet');
  });

  it('shows the payment status of each order (UNPAID when the API sends none)', async () => {
    const el = await render(of([{ ...order(5, 'Asha Rao', 1180, 'PLACED'), paymentStatus: 'PAID' }, order(6, 'Ravi K', 59, 'SHIPPED')]));
    const rows = el.querySelectorAll('tbody tr');
    expect(rows[0].textContent).toContain('PAID');
    expect(rows[1].textContent).toContain('UNPAID');
    expect(el.querySelector('thead')?.textContent).toContain('Payment');
  });
});
