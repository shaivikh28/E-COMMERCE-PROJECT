import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
export interface Customer { customerId: number; fullName: string; customerCode: string; email?: string; }
export interface Product { productId: number; sku: string; productName: string; unitPrice: number; stockQuantity: number; active: boolean; }
export interface OrderItem { productId: number; sku: string; productName: string; quantity: number; unitPrice: number; lineTotal: number; }
export interface OrderHistory { status: string; note: string; changedAt: string; }
export interface SalesOrder { orderId: number; customerId: number; customerName: string; orderDate: string; status: string; subtotal: number; taxAmount: number; grandTotal: number; items: OrderItem[]; statusHistory: OrderHistory[]; paymentMethod?: string | null; paymentStatus?: string; }
export interface PaymentRequest { method: string; upiId?: string; cardNumber?: string; cardHolder?: string; expiry?: string; cvv?: string; }
export interface Payment { paymentId: number; orderId: number; method: string; amount: number; status: string; reference: string; message: string; createdAt: string; }
export interface CreateOrder { customerId: number; items: { productId: number; quantity: number }[]; }
@Injectable({ providedIn: 'root' })
export class OrderService {
 private http = inject(HttpClient); private base = 'https://ecommerce-backend-5zjs.onrender.com/api';
 customers(): Observable<Customer[]> { return this.http.get<Customer[]>(`${this.base}/customers`); }
 products(): Observable<Product[]> { return this.http.get<Product[]>(`${this.base}/products`); }
 orders(): Observable<SalesOrder[]> { return this.http.get<SalesOrder[]>(`${this.base}/orders`); }
 order(id: number): Observable<SalesOrder> { return this.http.get<SalesOrder>(`${this.base}/orders/${id}`); }
 create(data: CreateOrder): Observable<SalesOrder> { return this.http.post<SalesOrder>(`${this.base}/orders`, data); }
taxRate(): Observable<{ taxRate: number }> { return this.http.get<{ taxRate: number }>(`${this.base}/orders/tax-rate`); }
 pay(orderId: number, data: PaymentRequest): Observable<Payment> { return this.http.post<Payment>(`${this.base}/orders/${orderId}/payments`, data); }
 payments(orderId: number): Observable<Payment[]> { return this.http.get<Payment[]>(`${this.base}/orders/${orderId}/payments`); }
 updateStatus(id: number, status: string, note: string): Observable<SalesOrder> { return this.http.patch<SalesOrder>(`${this.base}/orders/${id}/status`, {status,note}); }
}
