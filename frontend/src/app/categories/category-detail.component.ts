import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Category, CategoryService } from '../services/category';
import { Product, ProductService } from '../services/product';

@Component({
  selector: 'app-category-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
<section class="page">
  <a class="back" routerLink="/categories">← All categories</a>
  <p class="muted" *ngIf="loading">Loading…</p>
  <p class="error" *ngIf="error">{{error}}</p>
  <ng-container *ngIf="category">
    <div class="heading">
      <div><p class="eyebrow">CATEGORY DETAILS</p><h1>{{category.categoryName}}</h1>
        <p class="muted">{{category.description || 'No description'}}</p></div>
      <span class="badge" [class.off]="!category.active">{{category.active ? 'Active' : 'Inactive'}}</span>
    </div>
    <div class="panel">
      <h2>Products in this category ({{products.length}})</h2>
      <p class="muted" *ngIf="!products.length">No products yet.</p>
      <div class="line" *ngFor="let p of products">
        <div><strong><a [routerLink]="['/products', p.productId]">{{p.productName}}</a></strong><small>{{p.sku}} · stock {{p.stockQuantity}}</small></div>
        <strong>₹{{p.unitPrice | number:'1.2-2'}}</strong>
      </div>
    </div>
    <a class="primary" [routerLink]="['/categories', category.categoryId, 'edit']">Edit category</a>
  </ng-container>
</section>`
})
export class CategoryDetailComponent implements OnInit {
  private categories = inject(CategoryService);
  private productApi = inject(ProductService);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);
  category?: Category;
  products: Product[] = [];
  loading = true;
  error = '';

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id < 1) { this.error = 'Invalid category id.'; this.loading = false; this.cdr.detectChanges(); return; }
    this.categories.getCategory(id).subscribe({
      next: c => {
        this.category = c; this.loading = false; this.cdr.detectChanges();
this.productApi.getProducts().subscribe({
  next: p => {
    console.log('Category ID:', id);
    console.log('Products received:', p);

    this.products = p.filter(
      x => Number(x.category?.categoryId) === id
    );

    console.log('Matching products:', this.products);
    this.cdr.detectChanges();
  },
  error: e => {
    console.error('Products API error:', e);
    this.error = 'Could not load products for this category.';
    this.cdr.detectChanges();
  }
});      },
      error: e => { this.error = e?.error?.error || 'Could not load the category.'; this.loading = false; this.cdr.detectChanges(); }
    });
  }
}
