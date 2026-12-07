import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { OrderDetailComponent } from './order-detail.component';
import { OrderService, SalesOrder } from './order.service';

const sample = (status = 'PLACED'): SalesOrder => ({
  orderId: 5, customerId: 1, customerName: 'Asha Rao', orderDate: '2026-12-01T10:00:00', status,
  subtotal: 249.99, taxAmount: 45, grandTotal: 294.99,
  items: [
    { productId: 1, sku: 'K1', productName: 'Keyboard', quantity: 2, unitPrice: 100, lineTotal: 200 },
    { productId: 2, sku: 'M1', productName: 'Mouse', quantity: 1, unitPrice: 49.99, lineTotal: 49.99 }
  ],
  statusHistory: [{ status: 'PLACED', note: 'Order created', changedAt: '2026-12-01T10:00:00' }]
});

function setup(api: Record<string, unknown>, id = '5') {
  TestBed.configureTestingModule({
    imports: [OrderDetailComponent],
    providers: [
      provideRouter([]),
      { provide: OrderService, useValue: { payments: () => of([]), ...api } },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id }) } } }
    ]
  });
  const fixture = TestBed.createComponent(OrderDetailComponent);
  fixture.detectChanges();
  return { fixture, cmp: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
}

describe('OrderDetailComponent', () => {
  it('loads the order by id and shows customer, items, totals, status and history', async () => {
    const order = vi.fn().mockReturnValue(of(sample()));
    const { fixture, el } = setup({ order });
    await fixture.whenStable(); fixture.detectChanges();
    expect(order).toHaveBeenCalledWith(5);
    const text = el.textContent as string;
    expect(text).toContain('Order #5');
    expect(text).toContain('Asha Rao');
    expect(text).toContain('Keyboard');
    expect(text).toContain('2 × ₹100');
    expect(text).toContain('249.99');
    expect(text).toContain('45.00');
    expect(text).toContain('294.99');
    expect(text).toContain('PLACED');
    expect(text).toContain('Order created');
  });

  it('offers the update panel for open orders, excluding the current status', async () => {
    const { fixture, cmp, el } = setup({ order: () => of(sample('PROCESSING')) });
    await fixture.whenStable(); fixture.detectChanges();
    expect(el.querySelector('.update')).not.toBeNull();
    expect(cmp.statusOptions).toEqual(['SHIPPED', 'DELIVERED', 'CANCELLED']);
  });

  it('hides the update panel for DELIVERED and CANCELLED orders', async () => {
    for (const status of ['DELIVERED', 'CANCELLED']) {
      TestBed.resetTestingModule();
      const { fixture, el } = setup({ order: () => of(sample(status)) });
      await fixture.whenStable(); fixture.detectChanges();
      expect(el.querySelector('.update')).toBeNull();
    }
  });

  it('sends the selected status and note and shows the returned order', async () => {
    const updated = { ...sample('SHIPPED'), statusHistory: [...sample().statusHistory, { status: 'SHIPPED', note: 'Dispatched', changedAt: '2026-12-02T09:00:00' }] };
    const updateStatus = vi.fn().mockReturnValue(of(updated));
    const { fixture, cmp, el } = setup({ order: () => of(sample()), updateStatus });
    await fixture.whenStable();
    cmp.newStatus = 'SHIPPED'; cmp.note = 'Dispatched';
    cmp.update();
    fixture.detectChanges();
    expect(updateStatus).toHaveBeenCalledWith(5, 'SHIPPED', 'Dispatched');
    expect(cmp.order?.status).toBe('SHIPPED');
    expect(cmp.note).toBe('');
    expect(el.textContent).toContain('Dispatched');
  });

  it('cancelling sends CANCELLED and then hides further updates', async () => {
    const updateStatus = vi.fn().mockReturnValue(of(sample('CANCELLED')));
    const { fixture, cmp, el } = setup({ order: () => of(sample()), updateStatus });
    await fixture.whenStable();
    cmp.newStatus = 'CANCELLED'; cmp.update();
    fixture.detectChanges();
    expect(updateStatus).toHaveBeenCalledWith(5, 'CANCELLED', '');
    expect(el.querySelector('.update')).toBeNull();
  });

  it('shows the backend error when a status change is rejected and keeps the order', async () => {
    const updateStatus = vi.fn().mockReturnValue(throwError(() => ({ error: { error: 'A completed or cancelled order cannot be changed' } })));
    const { fixture, cmp } = setup({ order: () => of(sample()), updateStatus });
    await fixture.whenStable();
    cmp.update();
    expect(cmp.error).toBe('A completed or cancelled order cannot be changed');
    expect(cmp.updating).toBe(false);
    expect(cmp.order?.status).toBe('PLACED');
  });

  it('shows "Order not found" style errors from the API', async () => {
    const { fixture, el } = setup({ order: () => throwError(() => ({ error: { error: 'Order not found: 5' } })) });
    await fixture.whenStable(); fixture.detectChanges();
    expect(el.textContent).toContain('Order not found: 5');
  });

  it('rejects a non-numeric order id without calling the API', async () => {
    const order = vi.fn();
    const { fixture, el } = setup({ order }, 'abc');
    await fixture.whenStable(); fixture.detectChanges();
    expect(order).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Invalid order id');
  });

  describe('payment', () => {
    const unpaid = () => ({ ...sample(), paymentStatus: 'UNPAID', paymentMethod: null });
    const paidResponse = { paymentId: 1, orderId: 5, method: 'UPI', amount: 294.99, status: 'PAID', reference: 'UPI-AB12CD34', message: 'Paid by UPI success@upi', createdAt: '2026-12-02T09:00:00' };

    it('shows the payment status in the summary and the pay form for an unpaid order', async () => {
      const { fixture, el } = setup({ order: () => of(unpaid()) });
      await fixture.whenStable(); fixture.detectChanges();
      expect(el.querySelector('.pay-form')).not.toBeNull();
      expect(el.textContent).toContain('UNPAID');
      expect(el.textContent).toContain('No payment yet');
      expect(el.textContent).toContain('Test mode');
    });

    it('hides the pay form when the order is paid, refunded, waiting for COD or cancelled', async () => {
      for (const o of [{ ...sample(), paymentStatus: 'PAID', paymentMethod: 'UPI' }, { ...sample('CANCELLED'), paymentStatus: 'REFUNDED' },
        { ...sample(), paymentStatus: 'PENDING', paymentMethod: 'COD' }, { ...sample('CANCELLED'), paymentStatus: 'UNPAID' }]) {
        TestBed.resetTestingModule();
        const { fixture, el } = setup({ order: () => of(o) });
        await fixture.whenStable(); fixture.detectChanges();
        expect(el.querySelector('.pay-form')).toBeNull();
      }
    });

    it('lists the payment history returned by the API', async () => {
      const { fixture, el } = setup({ order: () => of({ ...sample(), paymentStatus: 'PAID', paymentMethod: 'UPI' }), payments: () => of([paidResponse]) });
      await fixture.whenStable(); fixture.detectChanges();
      expect(el.textContent).toContain('UPI-AB12CD34');
      expect(el.textContent).toContain('294.99');
    });

    it('does not break the page when the payment history cannot be loaded', async () => {
      const { fixture, cmp, el } = setup({ order: () => of(unpaid()), payments: () => throwError(() => ({ status: 500 })) });
      await fixture.whenStable(); fixture.detectChanges();
      expect(cmp.order?.orderId).toBe(5);
      expect(cmp.payments).toEqual([]);
      expect(el.textContent).toContain('Order #5');
    });

    it('validates the form first and sends nothing when it is invalid', async () => {
      const pay = vi.fn();
      const { fixture, cmp } = setup({ order: () => of(unpaid()), pay });
      await fixture.whenStable();
      cmp.paymentForm = { method: 'CARD', upiId: '', cardNumber: '4111111111111112', cardHolder: '', expiry: '13/99', cvv: '1' };
      cmp.pay();
      expect(pay).not.toHaveBeenCalled();
      expect(Object.keys(cmp.paymentErrors).sort()).toEqual(['cardHolder', 'cardNumber', 'cvv', 'expiry']);
    });

    it('pays by UPI, shows the reference and refreshes the order and history', async () => {
      const pay = vi.fn().mockReturnValue(of(paidResponse));
      const order = vi.fn().mockReturnValueOnce(of(unpaid())).mockReturnValue(of({ ...sample(), paymentStatus: 'PAID', paymentMethod: 'UPI' }));
      const payments = vi.fn().mockReturnValue(of([paidResponse]));
      const { fixture, cmp, el } = setup({ order, pay, payments });
      await fixture.whenStable();
      cmp.paymentForm = { ...cmp.paymentForm, method: 'UPI', upiId: ' success@upi ' };
      cmp.pay();
      fixture.detectChanges();
      expect(pay).toHaveBeenCalledWith(5, { method: 'UPI', upiId: 'success@upi' });
      expect(cmp.paymentMessage).toContain('UPI-AB12CD34');
      expect(cmp.order?.paymentStatus).toBe('PAID');
      expect(el.querySelector('.pay-form')).toBeNull();
    });

    it('sends the card fields, then clears the card number and CVV from the form', async () => {
      const pay = vi.fn().mockReturnValue(of({ ...paidResponse, method: 'CARD' }));
      const { fixture, cmp } = setup({ order: () => of(unpaid()), pay });
      await fixture.whenStable();
      cmp.paymentForm = { method: 'CARD', upiId: '', cardNumber: '4111 1111 1111 1111', cardHolder: ' Asha Rao ', expiry: '12/45', cvv: '123' };
      cmp.pay();
      expect(pay).toHaveBeenCalledWith(5, { method: 'CARD', cardNumber: '4111 1111 1111 1111', cardHolder: 'Asha Rao', expiry: '12/45', cvv: '123' });
      expect(cmp.paymentForm.cardNumber).toBe('');
      expect(cmp.paymentForm.cvv).toBe('');
    });

    it('cash on delivery sends only the method and shows the pending message', async () => {
      const pay = vi.fn().mockReturnValue(of({ ...paidResponse, method: 'COD', status: 'PENDING', message: 'Cash on delivery selected.' }));
      const { fixture, cmp } = setup({ order: () => of(unpaid()), pay });
      await fixture.whenStable();
      cmp.paymentForm = { ...cmp.paymentForm, method: 'COD' };
      cmp.pay();
      expect(pay).toHaveBeenCalledWith(5, { method: 'COD' });
      expect(cmp.paymentMessage).toBe('Cash on delivery selected.');
    });

    it('a declined payment shows the reason, keeps the form and allows another attempt', async () => {
      const pay = vi.fn().mockReturnValue(of({ ...paidResponse, status: 'FAILED', message: 'Card declined (test card)' }));
      const { fixture, cmp } = setup({ order: () => of(unpaid()), pay });
      await fixture.whenStable();
      cmp.paymentForm = { ...cmp.paymentForm, method: 'UPI', upiId: 'fail@upi' };
      cmp.pay();
      expect(cmp.paymentError).toContain('Card declined');
      expect(cmp.paymentError).toContain('try again');
      expect(cmp.paying).toBe(false);
      expect(cmp.canPay).toBe(true);
    });

    it('shows the server message when the request is rejected', async () => {
      const pay = vi.fn().mockReturnValue(throwError(() => ({ error: { error: 'This order is already paid' } })));
      const { fixture, cmp } = setup({ order: () => of(unpaid()), pay });
      await fixture.whenStable();
      cmp.paymentForm = { ...cmp.paymentForm, method: 'UPI', upiId: 'success@upi' };
      cmp.pay();
      expect(cmp.paymentError).toBe('This order is already paid');
      expect(cmp.paying).toBe(false);
    });
  });
});
