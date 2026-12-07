import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { OrderService, Customer, Product } from './order.service';
import { calcTotals, lineTotal, validateQuantity } from './order-calc';

@Component({
  selector: 'app-create-order',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
<section class="page narrow">
  <a class="back" routerLink="/orders">← All orders</a>
  <p class="eyebrow">ORDER MANAGEMENT</p><h1>Create order</h1>
  <p class="muted">Choose a customer and add products. Stock is checked and deducted when the order is placed.</p>
  <div class="panel form-panel">
    <p class="muted" *ngIf="loading">Loading customers and products…</p>
    <p class="error" *ngIf="loadError">{{loadError}}</p>
    <label>Customer
      <select [(ngModel)]="customerId" name="customer" required [disabled]="loading">
        <option [ngValue]="null">Select customer</option>
        <option *ngFor="let c of customers" [ngValue]="c.customerId">{{c.fullName}} ({{c.customerCode}})</option>
      </select>
    </label>
    <div class="add-row">
      <label class="grow">Product
        <select [(ngModel)]="productId" name="product" [disabled]="loading">
          <option [ngValue]="null">Select product</option>
          <option *ngFor="let p of availableProducts" [ngValue]="p.productId">{{p.productName}} · ₹{{p.unitPrice}} · stock {{p.stockQuantity}}</option>
        </select>
      </label>
      <label class="qty">Qty<input type="number" min="1" step="1" [(ngModel)]="quantity" name="quantity"></label>
      <button type="button" class="secondary" (click)="addItem()" [disabled]="loading">Add item</button>
    </div>
    <p class="error" *ngIf="error">{{error}}</p>
    <div class="line-items" *ngIf="items.length">
      <div class="line" *ngFor="let item of items;let i=index">
        <div><strong>{{item.product.productName}}</strong><small>₹{{item.product.unitPrice}} × {{item.quantity}}</small></div>
        <strong>₹{{lineOf(item) | number:'1.2-2'}}</strong>
        <button class="remove" (click)="remove(i)" type="button">Remove</button>
      </div>
    </div>
    <div class="totals">
      <div><span>Subtotal</span><strong>₹{{subtotal | number:'1.2-2'}}</strong></div>
      <div><span>{{ taxRate !== null ? 'Tax (' + (taxRate * 100 | number:'1.0-2') + '%)' : 'Tax' }}</span><strong>₹{{tax | number:'1.2-2'}}</strong></div>
      <div class="grand"><span>Grand total</span><strong>₹{{total | number:'1.2-2'}}</strong></div>
    </div>
    <button class="primary full" [disabled]="saving || loading || !items.length || !customerId" (click)="submit()">{{saving?'Placing order…':'Place order'}}</button>
  </div>
</section>`
})
export class CreateOrderComponent implements OnInit {
  private cdr = inject(ChangeDetectorRef);
  private api = inject(OrderService);
  private router = inject(Router);

  customers: Customer[] = [];
  products: Product[] = [];
  customerId: number | null = null;
  productId: number | null = null;
  quantity: number | null = 1;
  items: { product: Product; quantity: number }[] = [];
  /** Fraction (0.18 = 18%) supplied by the backend (orders.tax-rate); null until loaded. */
  taxRate: number | null = null;
  error = '';
  loadError = '';
  loading = true;
  saving = false;
  private pendingLoads = 3;

  get availableProducts() { return this.products.filter(p => p.active && p.stockQuantity > 0); }
  get subtotal() { return calcTotals(this.items.map(i => ({ unitPrice: i.product.unitPrice, quantity: i.quantity })), this.taxRate).subtotal; }
  get tax() { return calcTotals(this.items.map(i => ({ unitPrice: i.product.unitPrice, quantity: i.quantity })), this.taxRate).tax; }
  get total() { return calcTotals(this.items.map(i => ({ unitPrice: i.product.unitPrice, quantity: i.quantity })), this.taxRate).total; }
  lineOf(item: { product: Product; quantity: number }) { return lineTotal(item.product.unitPrice, item.quantity); }

  ngOnInit() {
    this.api.customers().subscribe({
      next: v => { this.customers = v; this.loaded(); },
      error: () => { this.loadError = 'Could not load customers. Check that the backend is running.'; this.loaded(); }
    });
    this.api.products().subscribe({
      next: v => { this.products = v; this.loaded(); },
      error: () => { this.loadError = 'Could not load products. Check that the backend is running.'; this.loaded(); }
    });
    this.api.taxRate().subscribe({
      next: v => { this.taxRate = Number(v.taxRate); this.loaded(); },
      error: () => { this.loadError = this.loadError || 'Could not load the tax rate; the preview excludes tax (the server still applies it).'; this.loaded(); }
    });
  }

  private loaded() {
    this.pendingLoads--;
    if (this.pendingLoads <= 0) this.loading = false;
    this.cdr.detectChanges();
  }

  addItem() {
    this.error = '';
    const p = this.products.find(x => x.productId === Number(this.productId));
    if (!p) { this.error = 'Select a product.'; return; }
    const existing = this.items.find(i => i.product.productId === p.productId);
    const problem = validateQuantity(this.quantity, p.stockQuantity - (existing?.quantity || 0), p.productName);
    if (problem) { this.error = problem; return; }
    const qty = this.quantity as number;
    if (existing) existing.quantity += qty; else this.items.push({ product: p, quantity: qty });
    this.productId = null;
    this.quantity = 1;
  }

  remove(i: number) { this.items.splice(i, 1); }

  submit() {
    this.error = '';
    if (!this.customerId || !this.items.length) { this.error = 'Select a customer and add at least one product.'; return; }
    this.saving = true;
    this.api.create({
      customerId: this.customerId,
      items: this.items.map(i => ({ productId: i.product.productId, quantity: i.quantity }))
    }).subscribe({
      next: o => { this.saving = false; this.router.navigate(['/orders', o.orderId]); },
      error: e => {
        this.error = e?.error?.error || 'Order could not be placed.';
        this.saving = false;
        // Stock may have changed; refresh so the dropdown shows current availability.
        this.api.products().subscribe({ next: v => this.products = v, error: () => {} });
      }
    });
  }
}
