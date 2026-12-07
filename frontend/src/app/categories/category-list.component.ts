import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Category, CategoryService } from '../services/category';

@Component({
  selector: 'app-category-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
<section class="page">
  <div class="heading">
    <div><p class="eyebrow">CATALOGUE</p><h1>Categories</h1><p class="muted">Group your products into categories.</p></div>
    <a class="primary" routerLink="/categories/new">＋ Add category</a>
  </div>
  <div class="panel ok" *ngIf="message">{{message}}</div>
  <div class="panel error" *ngIf="error">{{error}}</div>
  <input class="search" placeholder="Search categories…" [(ngModel)]="search" name="search">
  <div class="panel muted" *ngIf="loading">Loading categories…</div>
  <div class="panel" *ngIf="!loading && !error && filtered.length === 0">No categories found.</div>
  <div class="panel table-wrap" *ngIf="filtered.length">
    <table>
      <thead><tr><th>#</th><th>Name</th><th>Description</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>
        <tr *ngFor="let c of filtered">
          <td>{{c.categoryId}}</td><td>{{c.categoryName}}</td><td>{{c.description}}</td>
          <td><span class="badge" [class.off]="!c.active">{{c.active ? 'Active' : 'Inactive'}}</span></td>
          <td class="actions">
            <a [routerLink]="['/categories', c.categoryId]">View</a>
            <a [routerLink]="['/categories', c.categoryId, 'edit']">Edit</a>
            <button type="button" class="danger" (click)="remove(c)">Delete</button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</section>`
})
export class CategoryListComponent implements OnInit {
  private api = inject(CategoryService);
  private cdr = inject(ChangeDetectorRef);
  categories: Category[] = [];
  search = '';
  loading = true;
  error = '';
  message = '';

  get filtered(): Category[] {
    const q = this.search.trim().toLowerCase();
    return this.categories.filter(c => !q || `${c.categoryName} ${c.description ?? ''}`.toLowerCase().includes(q));
  }

  ngOnInit() { this.load(); }

  load() {
    this.loading = true;
    this.api.getCategories().subscribe({
      next: v => { this.categories = v; this.loading = false; this.cdr.detectChanges(); this.error = ''; },
      error: e => { this.error = e?.error?.error || 'Could not load categories. Check that the backend is running.'; this.loading = false; this.cdr.detectChanges(); }
    });
  }

  remove(c: Category) {
    if (!window.confirm(`Delete category "${c.categoryName}"?`)) return;
    this.api.deleteCategory(c.categoryId as number).subscribe({
      next: () => { this.message = `Category "${c.categoryName}" deleted.`; this.error = ''; this.load(); },
      error: e => { this.message = ''; this.error = e?.error?.error || 'Could not delete the category.'; }
    });
  }
}
