import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CategoryService } from './category';

describe('CategoryService', () => {
  let service: CategoryService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(CategoryService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('should be created', () => { expect(service).toBeTruthy(); });

  it('getCategories() GETs /api/categories', () => {
    let result: unknown;
    service.getCategories().subscribe(v => result = v);
    const req = http.expectOne('http://localhost:8080/api/categories');
    expect(req.request.method).toBe('GET');
    req.flush([{ categoryId: 1, categoryName: 'Audio' }]);
    expect(result).toEqual([{ categoryId: 1, categoryName: 'Audio' }]);
  });
});
