import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Customer, CustomerService } from '../services/customer';

@Component({
  selector: 'app-customer-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
<section class="page">
  <div class="heading">
    <div><p class="eyebrow">CUSTOMERS</p><h1>Customer directory</h1><p class="muted">People you sell to.</p></div>
    <a class="primary" routerLink="/customers/new">＋ Add customer</a>
  </div>
  <div class="panel ok" *ngIf="message">{{message}}</div>
  <div class="panel error" *ngIf="error">{{error}}</div>
  <input class="search" placeholder="Search by name, code, email or phone…" [(ngModel)]="search" name="search">
  <div class="panel muted" *ngIf="loading">Loading customers…</div>
  <div class="panel" *ngIf="!loading && !error && filtered.length === 0">No customers found.</div>
  <div class="panel table-wrap" *ngIf="filtered.length">
    <table>
      <thead><tr><th>Code</th><th>Name</th><th>Email</th><th>Phone</th><th>Actions</th></tr></thead>
      <tbody>
        <tr *ngFor="let c of filtered">
          <td>{{c.customerCode}}</td><td>{{c.fullName}}</td><td>{{c.email}}</td><td>{{c.phone}}</td>
          <td class="actions">
            <a [routerLink]="['/customers', c.customerId]">View</a>
            <a [routerLink]="['/customers', c.customerId, 'edit']">Edit</a>
            <button type="button" class="danger" (click)="remove(c)">Delete</button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</section>`
})
export class CustomerListComponent implements OnInit {
  private cdr = inject(ChangeDetectorRef);
  private api = inject(CustomerService);
  customers: Customer[] = [];
  search = '';
  loading = true;
  error = '';
  message = '';

  get filtered(): Customer[] {
    const q = this.search.trim().toLowerCase();
    return this.customers.filter(c => !q || `${c.customerCode} ${c.fullName} ${c.email ?? ''} ${c.phone ?? ''}`.toLowerCase().includes(q));
  }

  ngOnInit() { this.load(); }

  load() {
    this.loading = true;
    this.api.getCustomers().subscribe({
      next: v => { this.customers = v; this.loading = false; this.error = ''; this.cdr.detectChanges(); },
      error: e => { this.error = e?.error?.error || 'Could not load customers. Check that the backend is running.'; this.loading = false; this.cdr.detectChanges(); }
    });
  }

  remove(c: Customer) {
    if (!window.confirm(`Delete customer "${c.fullName}"?`)) return;
    this.api.deleteCustomer(c.customerId as number).subscribe({
      next: () => { this.message = `Customer "${c.fullName}" deleted.`; this.error = ''; this.load(); },
      error: e => { this.message = ''; this.error = e?.error?.error || 'Could not delete the customer.'; }
    });
  }
}
