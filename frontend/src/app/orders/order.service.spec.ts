import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { OrderService } from './order.service';

describe('OrderService', () => {
  let service: OrderService;
  let http: HttpTestingController;
  const base = 'http://localhost:8080/api';

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(OrderService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('orders() GETs /orders', () => {
    service.orders().subscribe();
    const req = http.expectOne(`${base}/orders`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('order(id) GETs /orders/{id}', () => {
    service.order(7).subscribe();
    const req = http.expectOne(`${base}/orders/7`);
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('create() POSTs the order body to /orders', () => {
    const body = { customerId: 1, items: [{ productId: 2, quantity: 3 }] };
    service.create(body).subscribe();
    const req = http.expectOne(`${base}/orders`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({});
  });

  it('updateStatus() PATCHes status and note to /orders/{id}/status', () => {
    service.updateStatus(7, 'SHIPPED', 'Dispatched').subscribe();
    const req = http.expectOne(`${base}/orders/7/status`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ status: 'SHIPPED', note: 'Dispatched' });
    req.flush({});
  });

  it('customers(), products() and taxRate() use the backend endpoints', () => {
    service.customers().subscribe();
    service.products().subscribe();
    service.taxRate().subscribe();
    http.expectOne(`${base}/customers`).flush([]);
    http.expectOne(`${base}/products`).flush([]);
    http.expectOne(`${base}/orders/tax-rate`).flush({ taxRate: 0.18 });
  });

  it('propagates HTTP errors to the subscriber', () => {
    let message = '';
    service.create({ customerId: 1, items: [] }).subscribe({ error: e => message = e.error.error });
    http.expectOne(`${base}/orders`).flush({ error: 'Insufficient stock' }, { status: 400, statusText: 'Bad Request' });
    expect(message).toBe('Insufficient stock');
  });

  it('pay() POSTs the payment to /orders/{id}/payments and payments() GETs the history', () => {
    service.pay(7, { method: 'UPI', upiId: 'success@upi' }).subscribe();
    const post = http.expectOne(`${base}/orders/7/payments`);
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual({ method: 'UPI', upiId: 'success@upi' });
    post.flush({});
    service.payments(7).subscribe();
    const get = http.expectOne(`${base}/orders/7/payments`);
    expect(get.request.method).toBe('GET');
    get.flush([]);
  });
});
