
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Product {
  productId?: number;
  sku: string;
  productName: string;
  category: {
    categoryId: number;
    categoryName: string;
  };
  unitPrice: number;
  stockQuantity: number;
  description: string;
  active: boolean;
}

export interface ProductPayload {
  sku: string;
  productName: string;
  category: { categoryId: number };
  unitPrice: number;
  stockQuantity: number;
  description: string | null;
  active: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class ProductService {

  private apiUrl = 'https://ecommerce-backend-5zjs.onrender.com/api/products';

  constructor(private http: HttpClient) {}

  getProducts(): Observable<Product[]> {
    return this.http.get<Product[]>(this.apiUrl);
  }

  /** Server-side search over name, SKU, description and category. */
  search(query: string): Observable<Product[]> {
    return this.http.get<Product[]>(this.apiUrl, { params: { search: query } });
  }

  getProduct(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.apiUrl}/${id}`);
  }

  createProduct(data: ProductPayload): Observable<Product> {
    return this.http.post<Product>(this.apiUrl, data);
  }

  updateProduct(id: number, data: ProductPayload): Observable<Product> {
    return this.http.put<Product>(`${this.apiUrl}/${id}`, data);
  }

  deleteProduct(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
