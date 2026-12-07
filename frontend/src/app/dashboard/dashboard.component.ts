import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DashboardService, DashboardSummary } from '../services/dashboard';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
<section class="page">
  <div class="heading">
    <div><p class="eyebrow">OVERVIEW</p><h1>Dashboard</h1><p class="muted">Live summary of customers, catalogue, stock and orders.</p></div>
    <a class="primary" routerLink="/orders/new">＋ New order</a>
  </div>
  <div class="panel muted" *ngIf="loading">Loading summary…</div>
  <div class="panel error" *ngIf="error">{{error}}</div>
  <ng-container *ngIf="summary">
    <div class="stat-grid">
      <a class="stat" routerLink="/customers"><span>Customers</span><strong>{{summary.totalCustomers}}</strong></a>
      <a class="stat" routerLink="/categories"><span>Categories</span><strong>{{summary.totalCategories}}</strong></a>
      <a class="stat" routerLink="/products"><span>Products ({{summary.activeProducts}} active)</span><strong>{{summary.totalProducts}}</strong></a>
      <div class="stat"><span>Units in stock</span><strong>{{summary.totalStockUnits}}</strong></div>
      <a class="stat" routerLink="/orders"><span>Orders</span><strong>{{summary.totalOrders}}</strong></a>
      <div class="stat accent"><span>Revenue (excl. cancelled)</span><strong>₹{{summary.totalRevenue | number:'1.2-2'}}</strong></div>
    </div>
    <div class="detail-grid">
      <div class="panel">
        <h2>Orders by status</h2>
        <div class="bar-row" *ngFor="let s of statuses">
          <span class="status" [attr.data-status]="s">{{s}}</span>
          <div class="bar"><div class="fill" [style.width.%]="percent(summary.ordersByStatus[s] ?? 0)" [attr.data-status]="s"></div></div>
          <strong>{{summary.ordersByStatus[s] ?? 0}}</strong>
        </div>
      </div>
      <div class="panel">
        <h2>Low stock alert</h2>
        <p class="muted" *ngIf="!summary.lowStockProducts.length">All active products have enough stock.</p>
        <div class="line" *ngFor="let p of summary.lowStockProducts">
          <div><strong><a [routerLink]="['/products', p.productId]">{{p.productName}}</a></strong><small>{{p.sku}}</small></div>
          <span class="badge" [class.off]="p.stockQuantity === 0" [class.warn]="p.stockQuantity > 0">{{p.stockQuantity}} left</span>
        </div>
      </div>
    </div>
    <div class="panel">
      <h2>Recent orders</h2>
      <p class="muted" *ngIf="!summary.recentOrders.length">No orders yet.</p>
      <div class="line" *ngFor="let o of summary.recentOrders">
        <div><strong><a [routerLink]="['/orders', o.orderId]">Order #{{o.orderId}}</a> · {{o.customerName}}</strong>
          <small>{{o.orderDate | date:'medium'}} · <span class="status" [attr.data-status]="o.status">{{o.status}}</span></small></div>
        <strong>₹{{o.grandTotal | number:'1.2-2'}}</strong>
      </div>
    </div>
  </ng-container>
</section>`
})
export class DashboardComponent implements OnInit {
  private api = inject(DashboardService);
  private cdr = inject(ChangeDetectorRef);
  summary?: DashboardSummary;
  loading = true;
  error = '';
  readonly statuses = ['PLACED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

  ngOnInit() {
    this.api.getSummary().subscribe({
      next: v => {
        // Defensive normalisation: zero orders / zero products must render, never throw.
        this.summary = {
          ...v,
          totalRevenue: Number(v?.totalRevenue ?? 0),
          ordersByStatus: v?.ordersByStatus ?? {},
          lowStockProducts: v?.lowStockProducts ?? [],
          recentOrders: v?.recentOrders ?? []
        };
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: e => { this.error = e?.error?.error || 'Could not load the dashboard. Check that the backend is running.'; this.loading = false; this.cdr.detectChanges(); }
    });
  }

  percent(count: number): number {
    const total = this.summary?.totalOrders ?? 0;
    return total > 0 ? Math.round(((count ?? 0) / total) * 100) : 0;
  }
}
