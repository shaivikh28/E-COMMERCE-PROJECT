import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CustomerFormComponent } from './customer-form.component';
import { CustomerService } from '../services/customer';

function setup(id: string | null, api: Record<string, unknown>) {
  TestBed.configureTestingModule({
    imports: [CustomerFormComponent],
    providers: [provideRouter([]), { provide: CustomerService, useValue: api },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id ? { id } : {}) } } }]
  });
  const fixture = TestBed.createComponent(CustomerFormComponent);
  const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  fixture.detectChanges();
  return { fixture, cmp: fixture.componentInstance, navigate, el: fixture.nativeElement as HTMLElement };
}

describe('CustomerFormComponent', () => {
  it('validates required fields, email and phone before calling the API', () => {
    const createCustomer = vi.fn();
    const { fixture, cmp, el } = setup(null, { createCustomer });
    const form = el.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(createCustomer).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Customer code is required');
    cmp.values = { customerCode: 'C1', fullName: 'Asha Rao', email: 'bad', phone: 'x', billingAddress: '', shippingAddress: '' };
    cmp.submit();
    expect(cmp.errors['email']).toBeDefined();
    expect(cmp.errors['phone']).toBeDefined();
    expect(createCustomer).not.toHaveBeenCalled();
  });

  it('sends blank optional fields as null and navigates to the directory', () => {
    const createCustomer = vi.fn().mockReturnValue(of({}));
    const { cmp, navigate } = setup(null, { createCustomer });
    cmp.values = { customerCode: 'CUST-1', fullName: 'Asha Rao', email: '', phone: '', billingAddress: '', shippingAddress: ' Mysuru ' };
    cmp.submit();
    expect(createCustomer).toHaveBeenCalledWith({ customerCode: 'CUST-1', fullName: 'Asha Rao', email: null, phone: null, billingAddress: null, shippingAddress: 'Mysuru' });
    expect(navigate).toHaveBeenCalledWith(['/customers']);
  });

  it('edit mode loads the customer and updates it', () => {
    const existing = { customerId: 3, customerCode: 'C3', fullName: 'Ravi Kumar', email: null, phone: null, billingAddress: null, shippingAddress: null };
    const updateCustomer = vi.fn().mockReturnValue(of({}));
    const { cmp } = setup('3', { getCustomer: () => of(existing), updateCustomer });
    expect(cmp.values.fullName).toBe('Ravi Kumar');
    cmp.values.fullName = 'Ravi K Kumar'; cmp.submit();
    expect((updateCustomer.mock.calls[0] as unknown[])[0]).toBe(3);
  });

  it('shows a duplicate-code error from the server', () => {
    const createCustomer = vi.fn().mockReturnValue(throwError(() => ({ error: { error: 'customer code exists' } })));
    const { cmp } = setup(null, { createCustomer });
    cmp.values = { customerCode: 'C1', fullName: 'Asha Rao', email: '', phone: '', billingAddress: '', shippingAddress: '' };
    cmp.submit();
    expect(cmp.apiError).toBe('customer code exists');
  });
});
