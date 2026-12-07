import { Routes } from '@angular/router';
import { DashboardComponent } from './dashboard/dashboard.component';
import { CatalogueComponent } from './catalogue.component';
import { CategoryListComponent } from './categories/category-list.component';
import { CategoryFormComponent } from './categories/category-form.component';
import { CategoryDetailComponent } from './categories/category-detail.component';
import { ProductListComponent } from './products/product-list.component';
import { ProductFormComponent } from './products/product-form.component';
import { ProductDetailComponent } from './products/product-detail.component';
import { CustomerListComponent } from './customers/customer-list.component';
import { CustomerFormComponent } from './customers/customer-form.component';
import { CustomerDetailComponent } from './customers/customer-detail.component';
import { OrderListComponent } from './orders/order-list.component';
import { CreateOrderComponent } from './orders/create-order.component';
import { OrderDetailComponent } from './orders/order-detail.component';
import { OrderHistoryComponent } from './orders/order-history.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', component: DashboardComponent },
  { path: 'catalogue', component: CatalogueComponent },
  { path: 'categories', pathMatch: 'full', component: CategoryListComponent },
  { path: 'categories/new', component: CategoryFormComponent },
  { path: 'categories/:id/edit', component: CategoryFormComponent },
  { path: 'categories/:id', component: CategoryDetailComponent },
  { path: 'products', pathMatch: 'full', component: ProductListComponent },
  { path: 'products/new', component: ProductFormComponent },
  { path: 'products/:id/edit', component: ProductFormComponent },
  { path: 'products/:id', component: ProductDetailComponent },
  { path: 'customers', pathMatch: 'full', component: CustomerListComponent },
  { path: 'customers/new', component: CustomerFormComponent },
  { path: 'customers/:id/edit', component: CustomerFormComponent },
  { path: 'customers/:id', component: CustomerDetailComponent },
  { path: 'orders', pathMatch: 'full', component: OrderListComponent },
  { path: 'orders/new', component: CreateOrderComponent },
  { path: 'orders/:id/history', component: OrderHistoryComponent },
  { path: 'orders/:id', component: OrderDetailComponent },
  { path: '**', redirectTo: '' }
];
