import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ProductService } from './product';

describe('ProductService', () => {
  let service: ProductService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ProductService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('should be created', () => { expect(service).toBeTruthy(); });

  it('getProducts() GETs /api/products', () => {
    let result: unknown;
    service.getProducts().subscribe(v => result = v);
    const req = http.expectOne('http://localhost:8080/api/products');
    expect(req.request.method).toBe('GET');
    req.flush([{ productId: 1, sku: 'S1' }]);
    expect(result).toEqual([{ productId: 1, sku: 'S1' }]);
  });
});
