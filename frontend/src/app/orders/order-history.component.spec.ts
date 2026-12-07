import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { OrderHistoryComponent } from './order-history.component';
import { OrderService, SalesOrder } from './order.service';

const order: SalesOrder = {
  orderId: 5, customerId: 1, customerName: 'Asha Rao', orderDate: '2026-12-01T10:00:00', status: 'SHIPPED',
  subtotal: 100, taxAmount: 18, grandTotal: 118, items: [],
  statusHistory: [
    { status: 'PLACED', note: 'Order created', changedAt: '2026-12-01T10:00:00' },
    { status: 'SHIPPED', note: 'Handed to courier', changedAt: '2026-12-02T09:00:00' }
  ]
};

async function render(api: Record<string, unknown>, id = '5') {
  await TestBed.configureTestingModule({
    imports: [OrderHistoryComponent],
    providers: [provideRouter([]), { provide: OrderService, useValue: api },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id }) } } }]
  }).compileComponents();
  const fixture = TestBed.createComponent(OrderHistoryComponent);
  fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('OrderHistoryComponent', () => {
  it('shows every status change with its note in order', async () => {
    const el = await render({ order: () => of(order) });
    const rows = el.querySelectorAll('.history-row');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('PLACED');
    expect(rows[1].textContent).toContain('Handed to courier');
    expect(el.textContent).toContain('Order #5');
  });

  it('shows the API error', async () => {
    expect((await render({ order: () => throwError(() => ({ error: { error: 'Order not found: 5' } })) })).textContent).toContain('Order not found: 5');
  });

  it('rejects an invalid id without calling the API', async () => {
    const order$ = vi.fn();
    const el = await render({ order: order$ }, 'abc');
    expect(order$).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Invalid order id');
  });
});
