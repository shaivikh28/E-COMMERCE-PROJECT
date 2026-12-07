import { Component, OnInit, inject, ChangeDetectorRef} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Product, ProductService } from '../services/product';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
<section class="page narrow">
  <a class="back" routerLink="/products">← All products</a>
  <p class="muted" *ngIf="loading">Loading…</p>
  <p class="error" *ngIf="error">{{error}}</p>
  <ng-container *ngIf="product">
    <div class="heading">
      <div><p class="eyebrow">PRODUCT DETAILS</p><h1>{{product.productName}}</h1><p class="muted">{{product.sku}}</p></div>
      <span class="badge" [class.off]="!product.active">{{product.active ? 'Active' : 'Inactive'}}</span>
    </div>
    <div class="panel kv">
      <div><span>Category</span><strong><a [routerLink]="['/categories', product.category?.categoryId]">{{product.category?.categoryName}}</a></strong></div>
      <div><span>Unit price</span><strong>₹{{product.unitPrice | number:'1.2-2'}}</strong></div>
      <div><span>Stock</span><strong>{{product.stockQuantity}} units</strong></div>
      <div><span>Description</span><strong>{{product.description || '—'}}</strong></div>
    </div>
    <div class="actions-row">
      <a class="primary" [routerLink]="['/products', product.productId, 'edit']">Edit product</a>
      <button type="button" class="secondary" (click)="remove()">Delete</button>
    </div>
  </ng-container>
</section>`
})
export class ProductDetailComponent implements OnInit {
  
  private cdr = inject(ChangeDetectorRef);
private api = inject(ProductService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  product?: Product;
  loading = true;
  error = '';

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id < 1) { this.error = 'Invalid product id.'; this.loading = false; this.cdr.detectChanges(); return; }
    this.api.getProduct(id).subscribe({
      next: p => { this.product = p; this.loading = false; this.cdr.detectChanges(); },
      error: e => { this.error = e?.error?.error || 'Could not load the product.'; this.loading = false; this.cdr.detectChanges(); }
    });
  }

  remove() {
    if (!this.product || !window.confirm(`Delete product "${this.product.productName}"?`)) return;
    this.api.deleteProduct(this.product.productId as number).subscribe({
      next: () => this.router.navigate(['/products']),
      error: e => { this.error = e?.error?.error || 'Could not delete the product.'; }
    });
  }
}
