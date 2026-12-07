import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CustomerDetailComponent } from './customer-detail.component';
import { CustomerService } from '../services/customer';
import { OrderService } from '../orders/order.service';

const customer = (shipping: string | null) => ({ customerId: 3, customerCode: 'C3', fullName: 'Ravi Kumar', email: 'ravi@example.com', phone: '9876500002', billingAddress: null, shippingAddress: shipping });
const order = (id: number, customerId: number) => ({ orderId: id, customerId, customerName: 'x', orderDate: '2026-12-01T10:00:00', status: 'PLACED', subtotal: 1, taxAmount: 0, grandTotal: 118, items: [], statusHistory: [] });

async function render(customerApi: Record<string, unknown>, orders: unknown[] = [], id = '3') {
  await TestBed.configureTestingModule({
    imports: [CustomerDetailComponent],
    providers: [provideRouter([]), { provide: CustomerService, useValue: customerApi }, { provide: OrderService, useValue: { orders: () => of(orders) } },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id }) } } }]
  }).compileComponents();
  const fixture = TestBed.createComponent(CustomerDetailComponent);
  fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges();
  return { cmp: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
}

describe('CustomerDetailComponent', () => {
  it('shows the customer, only that customer\'s orders, and a Google Maps link + embedded map', async () => {
    const { cmp, el } = await render({ getCustomer: () => of(customer('12 MG Road, Bengaluru')) }, [order(1, 3), order(2, 9)]);
    expect(el.textContent).toContain('Ravi Kumar');
    expect(cmp.orders.length).toBe(1);
    expect(el.querySelector('a.maplink')?.getAttribute('href')).toContain('google.com/maps/search');
    const frame = el.querySelector('iframe.map') as HTMLIFrameElement | null;
    expect(frame).not.toBeNull();
    expect(frame?.getAttribute('src')).toContain('maps.google.com/maps?q=12%20MG%20Road');
  });

  it('shows no map when there is no shipping address', async () => {
    const { el } = await render({ getCustomer: () => of(customer(null)) });
    expect(el.querySelector('iframe')).toBeNull();
    expect(el.querySelector('a.maplink')).toBeNull();
  });

  it('shows the API error and rejects an invalid id', async () => {
    expect((await render({ getCustomer: () => throwError(() => ({ error: { error: 'Customer not found: 3' } })) })).el.textContent).toContain('Customer not found: 3');
    TestBed.resetTestingModule();
    const getCustomer = vi.fn();
    expect((await render({ getCustomer }, [], 'abc')).el.textContent).toContain('Invalid customer id');
    expect(getCustomer).not.toHaveBeenCalled();
  });
});
