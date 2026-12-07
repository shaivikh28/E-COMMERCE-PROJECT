import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ProductFormComponent } from './product-form.component';
import { ProductService } from '../services/product';
import { CategoryService } from '../services/category';

function setup(id: string | null, productApi: Record<string, unknown>) {
  TestBed.configureTestingModule({
    imports: [ProductFormComponent],
    providers: [provideRouter([]), { provide: ProductService, useValue: productApi },
      { provide: CategoryService, useValue: { getCategories: () => of([{ categoryId: 1, categoryName: 'Electronics', description: '', active: true }]) } },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id ? { id } : {}) } } }]
  });
  const fixture = TestBed.createComponent(ProductFormComponent);
  const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  fixture.detectChanges();
  return { fixture, cmp: fixture.componentInstance, navigate, el: fixture.nativeElement as HTMLElement };
}

describe('ProductFormComponent', () => {
  it('blocks submit and shows messages for an empty form (no API call)', () => {
    const createProduct = vi.fn();
    const { fixture, cmp, el } = setup(null, { createProduct });
    const form = el.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(createProduct).not.toHaveBeenCalled();
    expect(Object.keys(cmp.errors).length).toBeGreaterThan(3);
    expect(el.textContent).toContain('SKU is required');
    expect(el.textContent).toContain('Please choose a category');
  });

  it('creates a product with the expected payload and returns to the list', () => {
    const createProduct = vi.fn().mockReturnValue(of({}));
    const { cmp, navigate } = setup(null, { createProduct });
    cmp.sku = ' KB-9 '; cmp.productName = 'Keyboard'; cmp.categoryId = 1; cmp.unitPrice = 499.5; cmp.stockQuantity = 4; cmp.description = '';
    cmp.submit();
    expect(createProduct).toHaveBeenCalledWith({ sku: 'KB-9', productName: 'Keyboard', category: { categoryId: 1 }, unitPrice: 499.5, stockQuantity: 4, description: null, active: true });
    expect(navigate).toHaveBeenCalledWith(['/products']);
  });

  it('edit mode loads the product and saves with PUT', () => {
    const product = { productId: 7, sku: 'S7', productName: 'Mouse', category: { categoryId: 1, categoryName: 'Electronics' }, unitPrice: 50, stockQuantity: 3, description: 'x', active: false };
    const updateProduct = vi.fn().mockReturnValue(of({}));
    const { cmp } = setup('7', { getProduct: () => of(product), updateProduct });
    expect(cmp.id).toBe(7); expect(cmp.productName).toBe('Mouse'); expect(cmp.active).toBe(false);
    cmp.unitPrice = 55; cmp.submit();
    expect(updateProduct).toHaveBeenCalled();
    expect((updateProduct.mock.calls[0] as unknown[])[0]).toBe(7);
  });

  it('shows the server error (e.g. duplicate SKU) and stays on the page', () => {
    const createProduct = vi.fn().mockReturnValue(throwError(() => ({ error: { error: 'SKU already exists' } })));
    const { cmp, navigate } = setup(null, { createProduct });
    cmp.sku = 'A'; cmp.productName = 'Pen'; cmp.categoryId = 1; cmp.unitPrice = 5; cmp.stockQuantity = 1;
    cmp.submit();
    expect(cmp.apiError).toBe('SKU already exists');
    expect(cmp.saving).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });
});
