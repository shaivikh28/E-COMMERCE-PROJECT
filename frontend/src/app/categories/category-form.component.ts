import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Category, CategoryService } from '../services/category';
import { Errors, emptyToNull, validateCategory } from '../validators';

@Component({
  selector: 'app-category-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
<section class="page narrow">
  <a class="back" routerLink="/categories">← All categories</a>
  <p class="eyebrow">CATALOGUE</p><h1>{{id ? 'Edit category' : 'Add category'}}</h1>
  <p class="muted" *ngIf="loading">Loading…</p>
  <form class="panel form-panel" *ngIf="!loading" (ngSubmit)="submit()" novalidate>
    <label>Category name
      <input name="categoryName" [(ngModel)]="values.categoryName" [class.invalid]="errors['categoryName']" maxlength="100">
      <span class="field-error" *ngIf="errors['categoryName']">{{errors['categoryName']}}</span>
    </label>
    <label>Description (optional)
      <input name="description" [(ngModel)]="values.description" [class.invalid]="errors['description']" maxlength="255">
      <span class="field-error" *ngIf="errors['description']">{{errors['description']}}</span>
    </label>
    <label class="checkbox"><input type="checkbox" name="active" [(ngModel)]="values.active"> Active</label>
    <p class="error" *ngIf="apiError">{{apiError}}</p>
    <button class="primary" type="submit" [disabled]="saving">{{saving ? 'Saving…' : (id ? 'Save changes' : 'Create category')}}</button>
  </form>
</section>`
})
export class CategoryFormComponent implements OnInit {
  private api = inject(CategoryService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);

  id: number | null = null;
  values: Category = { categoryName: '', description: '', active: true };
  errors: Errors = {};
  apiError = '';
  loading = false;
  saving = false;

  ngOnInit() {
    const raw = this.route.snapshot.paramMap.get('id');
    if (!raw) return;
    this.id = Number(raw);
    this.loading = true;
    this.api.getCategory(this.id).subscribe({
      next: v => { this.values = { ...v, description: v.description ?? '' }; this.loading = false; this.cdr.detectChanges(); },
      error: e => { this.apiError = e?.error?.error || 'Could not load the category.'; this.loading = false; this.cdr.detectChanges(); }
    });
  }

  submit() {
    this.errors = validateCategory(this.values);
    this.apiError = '';
    if (Object.keys(this.errors).length) return;
    const payload = { ...this.values, categoryName: this.values.categoryName.trim(), description: emptyToNull(this.values.description) } as unknown as Category;
    this.saving = true;
    const call = this.id ? this.api.updateCategory(this.id, payload) : this.api.createCategory(payload);
    call.subscribe({
      next: () => { this.saving = false; this.router.navigate(['/categories']); },
      error: e => { this.saving = false; this.apiError = e?.error?.error || 'Could not save the category.'; }
    });
  }
}
