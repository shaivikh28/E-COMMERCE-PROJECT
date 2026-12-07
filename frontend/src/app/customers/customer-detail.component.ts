import { Component, OnInit, inject, ChangeDetectorRef} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Customer, CustomerService } from '../services/customer';
import { OrderService, SalesOrder } from '../orders/order.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { mapsEmbedUrl, mapsUrl } from '../orders/maps';
import { GOOGLE_MAPS_API_KEY } from '../config';

@Component({
  selector: 'app-customer-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
<section class="page">
  <a class="back" routerLink="/customers">← All customers</a>
  <p class="muted" *ngIf="loading">Loading…</p>
  <p class="error" *ngIf="error">{{error}}</p>
  <ng-container *ngIf="customer">
    <div class="heading">
      <div><p class="eyebrow">CUSTOMER DETAILS</p><h1>{{customer.fullName}}</h1><p class="muted">{{customer.customerCode}}</p></div>
      <a class="primary" routerLink="/orders/new">＋ New order</a>
    </div>
    <div class="detail-grid">
      <div class="panel kv">
        <div><span>Email</span><strong>{{customer.email || '—'}}</strong></div>
        <div><span>Phone</span><strong>{{customer.phone || '—'}}</strong></div>
        <div><span>Billing address</span><strong>{{customer.billingAddress || '—'}}</strong></div>
        <div><span>Shipping address</span><strong>{{customer.shippingAddress || '—'}}
          <a *ngIf="shippingMap" class="maplink" [href]="shippingMap" target="_blank" rel="noopener">Open in Google Maps ↗</a></strong></div>
      </div>
      <div class="panel">
        <h2>Orders ({{orders.length}})</h2>
        <p class="muted" *ngIf="!orders.length">No orders yet.</p>
        <div class="line" *ngFor="let o of orders">
          <div><strong><a [routerLink]="['/orders', o.orderId]">Order #{{o.orderId}}</a></strong>
            <small>{{o.orderDate | date:'medium'}} · <span class="status" [attr.data-status]="o.status">{{o.status}}</span></small></div>
          <strong>₹{{o.grandTotal | number:'1.2-2'}}</strong>
        </div>
      </div>
    </div>
    <div class="panel" *ngIf="mapEmbed">
      <h2>Shipping location (Google Maps)</h2>
      <iframe class="map" [src]="mapEmbed" title="Shipping address on Google Maps" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
    </div>
    <div class="actions-row">
      <a class="primary" [routerLink]="['/customers', customer.customerId, 'edit']">Edit customer</a>
      <button type="button" class="secondary" (click)="remove()">Delete</button>
    </div>
  </ng-container>
</section>`
})
export class CustomerDetailComponent implements OnInit {
  
  private cdr = inject(ChangeDetectorRef);
private api = inject(CustomerService);
  private orderApi = inject(OrderService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private sanitizer = inject(DomSanitizer);
  /** Built once when the customer loads (a new object on every change detection would raise NG0100). */
  mapEmbed: SafeResourceUrl | null = null;
  customer?: Customer;
  orders: SalesOrder[] = [];
  loading = true;
  error = '';

  get shippingMap(): string | null { return mapsUrl(this.customer?.shippingAddress); }

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id < 1) { this.error = 'Invalid customer id.'; this.loading = false; this.cdr.detectChanges(); return; }
    this.api.getCustomer(id).subscribe({
      next: c => {
        this.customer = c; this.loading = false; this.cdr.detectChanges();
        const embed = mapsEmbedUrl(c.shippingAddress, GOOGLE_MAPS_API_KEY);
        this.mapEmbed = embed ? this.sanitizer.bypassSecurityTrustResourceUrl(embed) : null;
        this.cdr.detectChanges();
        this.orderApi.orders().subscribe({ next: o => { this.orders = o.filter(x => x.customerId === id); this.cdr.detectChanges(); }, error: () => {} });
      },
      error: e => { this.error = e?.error?.error || 'Could not load the customer.'; this.loading = false; this.cdr.detectChanges(); }
    });
  }

  remove() {
    if (!this.customer || !window.confirm(`Delete customer "${this.customer.fullName}"?`)) return;
    this.api.deleteCustomer(this.customer.customerId as number).subscribe({
      next: () => this.router.navigate(['/customers']),
      error: e => { this.error = e?.error?.error || 'Could not delete the customer.'; }
    });
  }
}
