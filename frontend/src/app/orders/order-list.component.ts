import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { OrderService, SalesOrder } from './order.service';
import { ordersToCsv } from './csv';

@Component({
  selector: 'app-order-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
<section class="page">
  <div class="heading">
    <div><p class="eyebrow">SALES</p><h1>Orders</h1><p class="muted">Track customer purchases and fulfillment.</p></div>
    <div class="actions-row"><button type="button" class="secondary" (click)="exportCsv()" [disabled]="!orders.length">Export CSV</button><a class="primary" routerLink="/orders/new">＋ Create order</a></div>
  </div>
  <div class="panel muted" *ngIf="loading">Loading orders…</div>
  <div class="panel error" *ngIf="error">{{error}}</div>
  <div class="panel" *ngIf="!loading && !error && orders.length===0">No orders yet. Create your first order.</div>
  <div class="panel table-wrap" *ngIf="orders.length">
    <table>
      <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th><th>Payment</th><th></th></tr></thead>
      <tbody>
        <tr *ngFor="let o of orders">
          <td>#{{o.orderId}}</td><td>{{o.customerName}}</td><td>{{o.orderDate | date:'medium'}}</td>
          <td>{{o.items.length}}</td><td>₹{{o.grandTotal | number:'1.2-2'}}</td>
          <td><span class="status" [attr.data-status]="o.status">{{o.status}}</span></td>
          <td><span class="status" [attr.data-status]="o.paymentStatus || 'UNPAID'">{{o.paymentStatus || 'UNPAID'}}</span></td>
          <td><a [routerLink]="['/orders',o.orderId]">View →</a></td>
        </tr>
      </tbody>
    </table>
  </div>
</section>`
})
export class OrderListComponent implements OnInit {
  private cdr = inject(ChangeDetectorRef);
  private api = inject(OrderService);
  orders: SalesOrder[] = [];
  error = '';
  loading = true;

  /** Additional feature: download all orders as a CSV file (opens in Excel / Google Sheets). */
  exportCsv() {
    const blob = new Blob([ordersToCsv(this.orders)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'orders.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  ngOnInit() {
    this.api.orders().subscribe({
      next: v => { this.orders = v; this.loading = false; this.cdr.detectChanges(); },
      error: e => {
        this.error = e?.error?.error || 'Could not load orders. Check that the backend is running.';
        this.loading = false; this.cdr.detectChanges();
      }
    });
  }
}
