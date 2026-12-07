import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { OrderService, Payment, PaymentRequest, SalesOrder } from './order.service';
import { PAYMENT_METHODS, PaymentForm, canPay, validatePayment } from './payment-validators';
import type { Errors } from '../validators';

const SETTABLE_STATUSES = ['PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const TERMINAL_STATUSES = ['DELIVERED', 'CANCELLED'];

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
<section class="page" *ngIf="loading"><a class="back" routerLink="/orders">← All orders</a><p class="muted">Loading order…</p></section>
<section class="page" *ngIf="order">
  <a class="back no-print" routerLink="/orders">← All orders</a>
  <div class="heading">
    <div><p class="eyebrow">ORDER DETAILS</p><h1>Order #{{order.orderId}}</h1>
      <p class="muted">Placed {{order.orderDate | date:'medium'}} · {{order.customerName}}</p></div>
    <span class="status large" [attr.data-status]="order.status">{{order.status}}</span>
  </div>
  <div class="actions-row no-print">
    <a class="secondary-link" [routerLink]="['/orders', order.orderId, 'history']">View status history</a>
    <button type="button" class="secondary" (click)="printInvoice()">Print invoice</button>
  </div>
  <div class="detail-grid">
    <div class="panel"><h2>Items ordered</h2>
      <div class="line" *ngFor="let i of order.items">
        <div><strong>{{i.productName}}</strong><small>{{i.sku}} · {{i.quantity}} × ₹{{i.unitPrice}}</small></div>
        <strong>₹{{i.lineTotal | number:'1.2-2'}}</strong>
      </div>
    </div>
    <div class="panel"><h2>Order summary</h2>
      <div class="totals">
        <div><span>Subtotal</span><strong>₹{{order.subtotal | number:'1.2-2'}}</strong></div>
        <div><span>Tax</span><strong>₹{{order.taxAmount | number:'1.2-2'}}</strong></div>
        <div class="grand"><span>Grand total</span><strong>₹{{order.grandTotal | number:'1.2-2'}}</strong></div>
        <div><span>Payment</span><strong><span class="status" [attr.data-status]="paymentStatus">{{paymentStatus}}</span><small *ngIf="order.paymentMethod"> via {{order.paymentMethod}}</small></strong></div>
      </div>
    </div>
  </div>
  <div class="panel pay-panel no-print">
    <h2>Payment</h2>
    <div class="line" *ngFor="let p of payments">
      <div><strong>{{p.method}} · <span class="status" [attr.data-status]="p.status">{{p.status}}</span></strong>
        <small>{{p.reference}} · {{p.message}} · {{p.createdAt | date:'medium'}}</small></div>
      <strong>₹{{p.amount | number:'1.2-2'}}</strong>
    </div>
    <p class="muted" *ngIf="!payments.length">No payment yet.</p>
    <p class="ok-text" *ngIf="paymentMessage">{{paymentMessage}}</p>
    <p class="error" *ngIf="paymentError">{{paymentError}}</p>
    <form *ngIf="canPay" class="form-panel pay-form" (ngSubmit)="pay()" novalidate>
      <p class="muted">Test mode: no real money moves. Use card 4111 1111 1111 1111 or UPI success@upi. Never enter real card details.</p>
      <label>Payment method
        <select name="payMethod" [(ngModel)]="paymentForm.method">
          <option *ngFor="let m of paymentMethods" [value]="m.value">{{m.label}}</option>
        </select>
      </label>
      <label *ngIf="paymentForm.method === 'UPI'">UPI id
        <input name="upiId" [(ngModel)]="paymentForm.upiId" [class.invalid]="paymentErrors['upiId']" placeholder="success@upi" autocomplete="off">
        <span class="field-error" *ngIf="paymentErrors['upiId']">{{paymentErrors['upiId']}}</span>
      </label>
      <ng-container *ngIf="paymentForm.method === 'CARD'">
        <label>Card number
          <input name="cardNumber" [(ngModel)]="paymentForm.cardNumber" [class.invalid]="paymentErrors['cardNumber']" inputmode="numeric" autocomplete="off" maxlength="23" placeholder="4111 1111 1111 1111">
          <span class="field-error" *ngIf="paymentErrors['cardNumber']">{{paymentErrors['cardNumber']}}</span>
        </label>
        <label>Card holder name
          <input name="cardHolder" [(ngModel)]="paymentForm.cardHolder" [class.invalid]="paymentErrors['cardHolder']" autocomplete="off" maxlength="60">
          <span class="field-error" *ngIf="paymentErrors['cardHolder']">{{paymentErrors['cardHolder']}}</span>
        </label>
        <div class="two-col">
          <label>Expiry (MM/YY)
            <input name="expiry" [(ngModel)]="paymentForm.expiry" [class.invalid]="paymentErrors['expiry']" autocomplete="off" maxlength="5" placeholder="12/30">
            <span class="field-error" *ngIf="paymentErrors['expiry']">{{paymentErrors['expiry']}}</span>
          </label>
          <label>CVV
            <input name="cvv" type="password" [(ngModel)]="paymentForm.cvv" [class.invalid]="paymentErrors['cvv']" autocomplete="off" maxlength="4">
            <span class="field-error" *ngIf="paymentErrors['cvv']">{{paymentErrors['cvv']}}</span>
          </label>
        </div>
      </ng-container>
      <p class="muted" *ngIf="paymentForm.method === 'COD'">Pay in cash when the order is delivered. The payment is marked PAID automatically on delivery.</p>
      <button class="primary" type="submit" [disabled]="paying">{{paying ? 'Processing…' : (paymentForm.method === 'COD' ? 'Confirm cash on delivery' : 'Pay ₹' + (order.grandTotal | number:'1.2-2'))}}</button>
    </form>
  </div>
  <div class="panel history"><h2>Status history</h2>
    <div class="history-row" *ngFor="let h of order.statusHistory">
      <span class="dot"></span>
      <div><strong>{{h.status}}</strong><small>{{h.note}}</small><small>{{h.changedAt | date:'medium'}}</small></div>
    </div>
  </div>
  <div class="panel update no-print" *ngIf="!isTerminal">
    <h2>Update order status</h2>
    <div class="add-row">
      <select [(ngModel)]="newStatus" name="status"><option *ngFor="let s of statusOptions" [value]="s">{{s | titlecase}}</option></select>
      <input [(ngModel)]="note" name="note" placeholder="Optional note" maxlength="500">
      <button class="primary" (click)="update()" [disabled]="updating">{{updating ? 'Updating…' : 'Update status'}}</button>
    </div>
    <p class="error" *ngIf="error">{{error}}</p>
  </div>
</section>
<section class="page" *ngIf="!order && !loading && error"><p class="error">{{error}}</p><a routerLink="/orders">Back to orders</a></section>`
})
export class OrderDetailComponent implements OnInit {
  private cdr = inject(ChangeDetectorRef);
  private api = inject(OrderService);
  private route = inject(ActivatedRoute);
  order?: SalesOrder;
  error = '';
  loading = true;
  updating = false;
  payments: Payment[] = [];
  paymentForm: PaymentForm = { method: 'UPI', upiId: '', cardNumber: '', cardHolder: '', expiry: '', cvv: '' };
  paymentErrors: Errors = {};
  paymentError = '';
  paymentMessage = '';
  paying = false;
  readonly paymentMethods = PAYMENT_METHODS;
  newStatus = 'PROCESSING';
  note = '';

  /** The current status is not offered again; DELIVERED/CANCELLED orders offer no update at all. */
  get statusOptions(): string[] { return SETTABLE_STATUSES.filter(s => s !== this.order?.status); }
  get paymentStatus(): string { return this.order?.paymentStatus || 'UNPAID'; }
  get canPay(): boolean { return !!this.order && canPay(this.order); }
  get isTerminal(): boolean { return !!this.order && TERMINAL_STATUSES.includes(this.order.status); }

  ngOnInit() { this.load(); }

  /** Additional feature: browser print dialog (choose "Save as PDF" for an invoice PDF). */
  printInvoice() { window.print(); }

  load() {
    const raw = this.route.snapshot.paramMap.get('id');
    const id = Number(raw);
    if (!raw || !Number.isInteger(id) || id < 1) {
      this.error = 'Invalid order id.';
      this.loading = false;
      return;
    }
    this.api.order(id).subscribe({
      next: v => { this.order = v; this.error = ''; this.loading = false; this.syncStatus(); this.loadPayments(id); this.cdr.detectChanges(); },
      error: e => { this.error = e?.error?.error || 'Could not load order.'; this.loading = false; this.cdr.detectChanges(); }
    });
  }

  private loadPayments(id: number) {
    // The payment history is secondary information: a failure here must not break the page.
    this.api.payments(id).subscribe({ next: v => { this.payments = v; this.cdr.detectChanges(); }, error: () => { this.payments = []; this.cdr.detectChanges(); } });
  }

  /** Validates the form, then sends it. Card number and CVV are cleared from the form after sending. */
  pay() {
    if (!this.order || this.paying || !this.canPay) return;
    this.paymentErrors = validatePayment(this.paymentForm);
    this.paymentError = '';
    this.paymentMessage = '';
    if (Object.keys(this.paymentErrors).length) return;
    const f = this.paymentForm;
    const id = this.order.orderId;
    const body: PaymentRequest = f.method === 'UPI' ? { method: 'UPI', upiId: f.upiId.trim() }
      : f.method === 'CARD' ? { method: 'CARD', cardNumber: f.cardNumber, cardHolder: f.cardHolder.trim(), expiry: f.expiry.trim(), cvv: f.cvv.trim() }
      : { method: 'COD' };
    this.paying = true;
    this.api.pay(id, body).subscribe({
      next: p => {
        this.paying = false;
        this.paymentForm = { ...this.paymentForm, cardNumber: '', cvv: '' };
        if (p.status === 'FAILED') this.paymentError = `${p.message || 'Payment failed.'} You can try again.`;
        else this.paymentMessage = p.status === 'PENDING' ? p.message : `Payment successful. Reference ${p.reference}`;
        this.cdr.detectChanges();
        this.api.order(id).subscribe({ next: o => { this.order = o; this.syncStatus(); this.cdr.detectChanges(); }, error: () => {} });
        this.loadPayments(id);
      },
      error: e => { this.paying = false; this.paymentError = e?.error?.error || 'Could not process the payment.'; this.cdr.detectChanges(); }
    });
  }

  private syncStatus() {
    if (!this.statusOptions.includes(this.newStatus)) this.newStatus = this.statusOptions[0] ?? '';
  }

  update() {
    if (!this.order || this.updating || this.isTerminal) return;
    this.updating = true;
    this.api.updateStatus(this.order.orderId, this.newStatus, this.note).subscribe({
      next: v => { this.order = v; this.note = ''; this.error = ''; this.updating = false; this.syncStatus(); this.cdr.detectChanges(); },
      error: e => { this.error = e?.error?.error || 'Could not update status.'; this.updating = false; this.cdr.detectChanges(); }
    });
  }
}
