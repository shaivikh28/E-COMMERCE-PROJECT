import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ProductListComponent } from './product-list.component';
import { ProductService } from '../services/product';
import { CategoryService } from '../services/category';

const cat = (id: number, name: string) => ({ categoryId: id, categoryName: name });
const products = [
  { productId: 1, sku: 'KB-1', productName: 'Keyboard', category: cat(1, 'Electronics'), unitPrice: 100, stockQuantity: 10, description: '', active: true },
  { productId: 2, sku: 'BK-1', productName: 'Novel', category: cat(2, 'Books'), unitPrice: 20, stockQuantity: 2, description: '', active: true }
];

async function render(productApi: Record<string, unknown>) {
  await TestBed.configureTestingModule({
    imports: [ProductListComponent],
    providers: [provideRouter([]), { provide: ProductService, useValue: productApi },
      { provide: CategoryService, useValue: { getCategories: () => of([
        { categoryId: 1, categoryName: 'Electronics', description: '', active: true },
        { categoryId: 2, categoryName: 'Books', description: '', active: true }
      ]) } }]
  }).compileComponents();
  const fixture = TestBed.createComponent(ProductListComponent);
  fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges();
  return { fixture, cmp: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
}

describe('ProductListComponent', () => {
  it('lists products with price, stock and actions', async () => {
    const { el } = await render({ getProducts: () => of(products) });
    expect(el.querySelectorAll('tbody tr').length).toBe(2);
    expect(el.textContent).toContain('Keyboard');
    expect(el.textContent).toContain('100.00');
  });

  it('category filter narrows the list', async () => {
    const { fixture, cmp, el } = await render({ getProducts: () => of(products) });
    const select = el.querySelector('select[name="categoryFilter"]') as HTMLSelectElement;
    select.value = select.options[2].value;
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
    expect(el.textContent).toContain('Novel');
  });

  it('search calls the backend search endpoint after the typing delay', async () => {
    vi.useFakeTimers();
    try {
      const search = vi.fn().mockReturnValue(of([products[1]]));
      const { cmp } = await render({ getProducts: () => of(products), search });
      cmp.search = 'novel'; cmp.onSearch();
      vi.advanceTimersByTime(300);
      expect(search).toHaveBeenCalledWith('novel');
      expect(cmp.products.length).toBe(1);
    } finally { vi.useRealTimers(); }
  });

  it('shows empty and error states', async () => {
    expect((await render({ getProducts: () => of([]) })).el.textContent).toContain('No products found');
    TestBed.resetTestingModule();
    expect((await render({ getProducts: () => throwError(() => ({ status: 0 })) })).el.textContent).toContain('Could not load products');
  });

  it('delete asks for confirmation, calls the API, and surfaces a conflict error', async () => {
    const deleteProduct = vi.fn().mockReturnValue(of(null));
    const { cmp } = await render({ getProducts: () => of(products), deleteProduct });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    cmp.remove(products[0] as never);
    expect(deleteProduct).toHaveBeenCalledWith(1);
    deleteProduct.mockReturnValue(throwError(() => ({ error: { error: 'used by an order' } })));
    cmp.remove(products[1] as never);
    expect(cmp.error).toBe('used by an order');
  });
});
