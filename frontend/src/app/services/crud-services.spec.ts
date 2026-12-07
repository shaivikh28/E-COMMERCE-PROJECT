import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ProductService } from './product';
import { CategoryService } from './category';
import { CustomerService } from './customer';
import { DashboardService } from './dashboard';

const base = 'http://localhost:8080/api';

describe('CRUD services', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('ProductService: search, get, create, update, delete', () => {
    const s = TestBed.inject(ProductService);
    s.search('mouse').subscribe();
    const search = http.expectOne(r => r.url === `${base}/products` && r.params.get('search') === 'mouse');
    expect(search.request.method).toBe('GET'); search.flush([]);
    s.getProduct(3).subscribe(); http.expectOne(`${base}/products/3`).flush({});
    const payload = { sku: 'A', productName: 'Pen', category: { categoryId: 1 }, unitPrice: 5, stockQuantity: 2, description: null, active: true };
    s.createProduct(payload).subscribe();
    const post = http.expectOne(`${base}/products`); expect(post.request.method).toBe('POST'); expect(post.request.body).toEqual(payload); post.flush({});
    s.updateProduct(3, payload).subscribe();
    const put = http.expectOne(`${base}/products/3`); expect(put.request.method).toBe('PUT'); put.flush({});
    s.deleteProduct(3).subscribe();
    const del = http.expectOne(`${base}/products/3`); expect(del.request.method).toBe('DELETE'); del.flush(null);
  });

  it('CategoryService: get, create, update, delete', () => {
    const s = TestBed.inject(CategoryService);
    const c = { categoryName: 'Audio', description: '', active: true };
    s.getCategory(2).subscribe(); http.expectOne(`${base}/categories/2`).flush({});
    s.createCategory(c).subscribe(); expect(http.expectOne(`${base}/categories`).request.method).toBe('POST');
    s.updateCategory(2, c).subscribe(); expect(http.expectOne(`${base}/categories/2`).request.method).toBe('PUT');
    s.deleteCategory(2).subscribe(); expect(http.expectOne(`${base}/categories/2`).request.method).toBe('DELETE');
  });

  it('CustomerService: list, get, create, update, delete', () => {
    const s = TestBed.inject(CustomerService);
    const c = { customerCode: 'C1', fullName: 'Asha Rao', email: null, phone: null, billingAddress: null, shippingAddress: null };
    s.getCustomers().subscribe(); http.expectOne(`${base}/customers`).flush([]);
    s.getCustomer(4).subscribe(); http.expectOne(`${base}/customers/4`).flush({});
    s.createCustomer(c).subscribe(); expect(http.expectOne(`${base}/customers`).request.method).toBe('POST');
    s.updateCustomer(4, c).subscribe(); expect(http.expectOne(`${base}/customers/4`).request.method).toBe('PUT');
    s.deleteCustomer(4).subscribe(); expect(http.expectOne(`${base}/customers/4`).request.method).toBe('DELETE');
  });

  it('DashboardService: GET /dashboard', () => {
    TestBed.inject(DashboardService).getSummary().subscribe();
    const req = http.expectOne(`${base}/dashboard`); expect(req.request.method).toBe('GET'); req.flush({});
  });
});
