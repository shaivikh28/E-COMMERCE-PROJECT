import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { OrderService, SalesOrder } from './order.service';

@Component({
  selector: 'app-order-history',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
<section class="page narrow">
  <a class="back" [routerLink]="order ? ['/orders', order.orderId] : ['/orders']">← Back to order</a>
  <p class="muted" *ngIf="loading">Loading history…</p>
  <p class="error" *ngIf="error">{{error}}</p>
  <ng-container *ngIf="order">
    <div class="heading">
      <div><p class="eyebrow">ORDER STATUS HISTORY</p><h1>Order #{{order.orderId}}</h1>
        <p class="muted">{{order.customerName}} · placed {{order.orderDate | date:'medium'}}</p></div>
      <span class="status large" [attr.data-status]="order.status">{{order.status}}</span>
    </div>
    <div class="panel timeline">
      <p class="muted" *ngIf="!order.statusHistory.length">No history recorded.</p>
      <div class="history-row" *ngFor="let h of order.statusHistory; let first = first">
        <span class="dot"></span>
        <div>
          <strong><span class="status" [attr.data-status]="h.status">{{h.status}}</span></strong>
          <small>{{h.changedAt | date:'medium'}}</small>
          <small *ngIf="h.note">Note: {{h.note}}</small>
          <small *ngIf="first">Order was created</small>
        </div>
      </div>
    </div>
  </ng-container>
</section>`
})
export class OrderHistoryComponent implements OnInit {
  private api = inject(OrderService);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);
  order?: SalesOrder;
  loading = true;
  error = '';

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id < 1) { this.error = 'Invalid order id.'; this.loading = false; this.cdr.detectChanges(); return; }
    this.api.order(id).subscribe({
      next: v => { this.order = v; this.loading = false; this.cdr.detectChanges(); },
      error: e => { this.error = e?.error?.error || 'Could not load the order history.'; this.loading = false; this.cdr.detectChanges(); }
    });
  }
}
