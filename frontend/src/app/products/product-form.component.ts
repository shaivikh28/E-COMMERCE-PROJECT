import { Component, OnInit, inject, ChangeDetectorRef} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ProductService } from '../services/product';
import { Category, CategoryService } from '../services/category';
import { Errors, emptyToNull, validateProduct } from '../validators';

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
<section class="page narrow">
  <a class="back" routerLink="/products">← All products</a>
  <p class="eyebrow">CATALOGUE</p><h1>{{id ? 'Edit product' : 'Add product'}}</h1>
  <p class="muted" *ngIf="loading">Loading…</p>
  <form class="panel form-panel" *ngIf="!loading" (ngSubmit)="submit()" novalidate>
    <label>SKU
      <input name="sku" [(ngModel)]="sku" [class.invalid]="errors['sku']" maxlength="50" placeholder="e.g. KB-001">
      <span class="field-error" *ngIf="errors['sku']">{{errors['sku']}}</span>
    </label>
    <label>Product name
      <input name="productName" [(ngModel)]="productName" [class.invalid]="errors['productName']" maxlength="150">
      <span class="field-error" *ngIf="errors['productName']">{{errors['productName']}}</span>
    </label>
    <label>Category
      <select name="categoryId" [(ngModel)]="categoryId" [class.invalid]="errors['categoryId']">
        <option [ngValue]="null">Select category</option>
        <option *ngFor="let c of categories" [ngValue]="c.categoryId">{{c.categoryName}}</option>
      </select>
      <span class="field-error" *ngIf="errors['categoryId']">{{errors['categoryId']}}</span>
    </label>
    <div class="two-col">
      <label>Unit price (₹)
        <input type="number" step="0.01" min="0" name="unitPrice" [(ngModel)]="unitPrice" [class.invalid]="errors['unitPrice']">
        <span class="field-error" *ngIf="errors['unitPrice']">{{errors['unitPrice']}}</span>
      </label>
      <label>Stock quantity
        <input type="number" step="1" min="0" name="stockQuantity" [(ngModel)]="stockQuantity" [class.invalid]="errors['stockQuantity']">
        <span class="field-error" *ngIf="errors['stockQuantity']">{{errors['stockQuantity']}}</span>
      </label>
    </div>
    <label>Description (optional)
      <input name="description" [(ngModel)]="description" [class.invalid]="errors['description']" maxlength="500">
      <span class="field-error" *ngIf="errors['description']">{{errors['description']}}</span>
    </label>
    <label class="checkbox"><input type="checkbox" name="active" [(ngModel)]="active"> Active (available for orders)</label>
    <p class="error" *ngIf="apiError">{{apiError}}</p>
    <button class="primary" type="submit" [disabled]="saving">{{saving ? 'Saving…' : (id ? 'Save changes' : 'Create product')}}</button>
  </form>
</section>`
})
export class ProductFormComponent implements OnInit {
  
  private cdr = inject(ChangeDetectorRef);
private api = inject(ProductService);
  private categoryApi = inject(CategoryService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  id: number | null = null;
  categories: Category[] = [];
  sku = '';
  productName = '';
  categoryId: number | null = null;
  unitPrice: number | null = null;
  stockQuantity: number | null = 0;
  description = '';
  active = true;
  errors: Errors = {};
  apiError = '';
  loading = false;
  saving = false;

  ngOnInit() {
    this.categoryApi.getCategories().subscribe({
      next: v => this.categories = v,
      error: () => { this.apiError = 'Could not load categories. Check that the backend is running.'; }
    });
    const raw = this.route.snapshot.paramMap.get('id');
    if (!raw) return;
    this.id = Number(raw);
    this.loading = true;
    this.api.getProduct(this.id).subscribe({
      next: p => {
        this.sku = p.sku; this.productName = p.productName; this.categoryId = p.category?.categoryId ?? null;
        this.unitPrice = p.unitPrice; this.stockQuantity = p.stockQuantity; this.description = p.description ?? ''; this.active = p.active;
        this.loading = false; this.cdr.detectChanges();
      },
      error: e => { this.apiError = e?.error?.error || 'Could not load the product.'; this.loading = false; this.cdr.detectChanges(); }
    });
  }

  submit() {
    this.errors = validateProduct({ sku: this.sku, productName: this.productName, categoryId: this.categoryId,
      unitPrice: this.unitPrice, stockQuantity: this.stockQuantity, description: this.description });
    this.apiError = '';
    if (Object.keys(this.errors).length) return;
    const payload = {
      sku: this.sku.trim(), productName: this.productName.trim(), category: { categoryId: this.categoryId as number },
      unitPrice: this.unitPrice as number, stockQuantity: this.stockQuantity as number,
      description: emptyToNull(this.description), active: this.active
    };
    this.saving = true;
    const call = this.id ? this.api.updateProduct(this.id, payload) : this.api.createProduct(payload);
    call.subscribe({
      next: () => { this.saving = false; this.router.navigate(['/products']); },
      error: e => { this.saving = false; this.apiError = e?.error?.error || 'Could not save the product.'; }
    });
  }
}
