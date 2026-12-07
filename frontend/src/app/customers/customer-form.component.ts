import { Component, OnInit, inject, ChangeDetectorRef} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Customer, CustomerService } from '../services/customer';
import { Errors, emptyToNull, validateCustomer } from '../validators';

@Component({
  selector: 'app-customer-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
<section class="page narrow">
  <a class="back" routerLink="/customers">← All customers</a>
  <p class="eyebrow">CUSTOMERS</p><h1>{{id ? 'Edit customer' : 'Add customer'}}</h1>
  <p class="muted" *ngIf="loading">Loading…</p>
  <form class="panel form-panel" *ngIf="!loading" (ngSubmit)="submit()" novalidate>
    <label>Customer code
      <input name="customerCode" [(ngModel)]="values.customerCode" [class.invalid]="errors['customerCode']" maxlength="50" placeholder="e.g. CUST-001">
      <span class="field-error" *ngIf="errors['customerCode']">{{errors['customerCode']}}</span>
    </label>
    <label>Full name
      <input name="fullName" [(ngModel)]="values.fullName" [class.invalid]="errors['fullName']" maxlength="150">
      <span class="field-error" *ngIf="errors['fullName']">{{errors['fullName']}}</span>
    </label>
    <div class="two-col">
      <label>Email (optional)
        <input name="email" [(ngModel)]="values.email" [class.invalid]="errors['email']" maxlength="150" placeholder="name@example.com">
        <span class="field-error" *ngIf="errors['email']">{{errors['email']}}</span>
      </label>
      <label>Phone (optional)
        <input name="phone" [(ngModel)]="values.phone" [class.invalid]="errors['phone']" maxlength="20" placeholder="9876543210">
        <span class="field-error" *ngIf="errors['phone']">{{errors['phone']}}</span>
      </label>
    </div>
    <label>Billing address (optional)
      <input name="billingAddress" [(ngModel)]="values.billingAddress" [class.invalid]="errors['billingAddress']" maxlength="255">
      <span class="field-error" *ngIf="errors['billingAddress']">{{errors['billingAddress']}}</span>
    </label>
    <label>Shipping address (optional)
      <input name="shippingAddress" [(ngModel)]="values.shippingAddress" [class.invalid]="errors['shippingAddress']" maxlength="255">
      <span class="field-error" *ngIf="errors['shippingAddress']">{{errors['shippingAddress']}}</span>
    </label>
    <p class="error" *ngIf="apiError">{{apiError}}</p>
    <button class="primary" type="submit" [disabled]="saving">{{saving ? 'Saving…' : (id ? 'Save changes' : 'Create customer')}}</button>
  </form>
</section>`
})
export class CustomerFormComponent implements OnInit {
  
  private cdr = inject(ChangeDetectorRef);
private api = inject(CustomerService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  id: number | null = null;
  values: Customer = { customerCode: '', fullName: '', email: '', phone: '', billingAddress: '', shippingAddress: '' };
  errors: Errors = {};
  apiError = '';
  loading = false;
  saving = false;

  ngOnInit() {
    const raw = this.route.snapshot.paramMap.get('id');
    if (!raw) return;
    this.id = Number(raw);
    this.loading = true;
    this.api.getCustomer(this.id).subscribe({
      next: c => {
        this.values = { ...c, email: c.email ?? '', phone: c.phone ?? '', billingAddress: c.billingAddress ?? '', shippingAddress: c.shippingAddress ?? '' };
        this.loading = false; this.cdr.detectChanges();
      },
      error: e => { this.apiError = e?.error?.error || 'Could not load the customer.'; this.loading = false; this.cdr.detectChanges(); }
    });
  }

  submit() {
    this.errors = validateCustomer(this.values);
    this.apiError = '';
    if (Object.keys(this.errors).length) return;
    const v = this.values;
    const payload: Customer = {
      customerCode: v.customerCode.trim(), fullName: v.fullName.trim(), email: emptyToNull(v.email), phone: emptyToNull(v.phone),
      billingAddress: emptyToNull(v.billingAddress), shippingAddress: emptyToNull(v.shippingAddress)
    };
    this.saving = true;
    const call = this.id ? this.api.updateCustomer(this.id, payload) : this.api.createCustomer(payload);
    call.subscribe({
      next: () => { this.saving = false; this.router.navigate(['/customers']); },
      error: e => { this.saving = false; this.apiError = e?.error?.error || 'Could not save the customer.'; }
    });
  }
}
