import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface DashboardSummary {
  totalCustomers: number;
  totalCategories: number;
  totalProducts: number;
  activeProducts: number;
  totalStockUnits: number;
  totalOrders: number;
  totalRevenue: number;
  ordersByStatus: Record<string, number>;
  lowStockProducts: { productId: number; productName: string; sku: string; stockQuantity: number }[];
  recentOrders: { orderId: number; customerName: string; status: string; grandTotal: number; orderDate: string }[];
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  constructor(private http: HttpClient) {}

  getSummary(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>('https://ecommerce-backend-5zjs.onrender.com/api/dashboard');
  }
}
