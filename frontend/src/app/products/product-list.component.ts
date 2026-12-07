import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Product, ProductService } from '../services/product';
import { Category, CategoryService } from '../services/category';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
<section class="page">
  <div class="heading">
    <div><p class="eyebrow">CATALOGUE</p><h1>Products</h1><p class="muted">Search, add, edit and remove products.</p></div>
    <a class="primary" routerLink="/products/new">＋ Add product</a>
  </div>
  <div class="panel ok" *ngIf="message">{{message}}</div>
  <div class="panel error" *ngIf="error">{{error}}</div>
  <div class="toolbar">
    <input class="search" placeholder="Search by name, SKU, description or category…" [(ngModel)]="search" name="search" (ngModelChange)="onSearch()">
    <select [(ngModel)]="categoryFilter" name="categoryFilter">
      <option [ngValue]="null">All categories</option>
      <option *ngFor="let c of categories" [ngValue]="c.categoryId">{{c.categoryName}}</option>
    </select>
  </div>
  <div class="panel muted" *ngIf="loading">Loading products…</div>
  <div class="panel" *ngIf="!loading && !error && filtered.length === 0">No products found.</div>
  <div class="panel table-wrap" *ngIf="filtered.length">
    <table>
      <thead><tr><th>SKU</th><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>
        <tr *ngFor="let p of filtered">
          <td>{{p.sku}}</td><td>{{p.productName}}</td><td>{{p.category?.categoryName}}</td>
          <td>₹{{p.unitPrice | number:'1.2-2'}}</td>
          <td><span class="badge" [class.off]="p.stockQuantity === 0" [class.warn]="p.stockQuantity > 0 && p.stockQuantity <= 5">{{p.stockQuantity}}</span></td>
          <td><span class="badge" [class.off]="!p.active">{{p.active ? 'Active' : 'Inactive'}}</span></td>
          <td class="actions">
            <a [routerLink]="['/products', p.productId]">View</a>
            <a [routerLink]="['/products', p.productId, 'edit']">Edit</a>
            <button type="button" class="danger" (click)="remove(p)">Delete</button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</section>`
})
export class ProductListComponent implements OnInit {
  private api = inject(ProductService);
  private cdr = inject(ChangeDetectorRef);
  private categoryApi = inject(CategoryService);
  products: Product[] = [];
  categories: Category[] = [];
  search = '';
  categoryFilter: number | null = null;
  loading = true;
  error = '';
  message = '';
  private timer: ReturnType<typeof setTimeout> | undefined;

  get filtered(): Product[] {
    return this.products.filter(p => this.categoryFilter === null || p.category?.categoryId === this.categoryFilter);
  }

  ngOnInit() {
    this.categoryApi.getCategories().subscribe({ next: v => this.categories = v, error: () => {} });
    this.load();
  }

  /** Waits 250 ms after typing stops, then asks the backend (GET /api/products?search=...). */
  onSearch() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.load(), 250);
  }

  load() {
    this.loading = true;
    const q = this.search.trim();
    (q ? this.api.search(q) : this.api.getProducts()).subscribe({
      next: v => { this.products = v; this.loading = false; this.cdr.detectChanges(); this.error = ''; },
      error: e => { this.error = e?.error?.error || 'Could not load products. Check that the backend is running.'; this.loading = false; this.cdr.detectChanges(); }
    });
  }

  remove(p: Product) {
    if (!window.confirm(`Delete product "${p.productName}"?`)) return;
    this.api.deleteProduct(p.productId as number).subscribe({
      next: () => { this.message = `Product "${p.productName}" deleted.`; this.error = ''; this.load(); },
      error: e => { this.message = ''; this.error = e?.error?.error || 'Could not delete the product.'; }
    });
  }
}
