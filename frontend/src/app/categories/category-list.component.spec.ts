import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CategoryListComponent } from './category-list.component';
import { CategoryService } from '../services/category';

const cats = [
  { categoryId: 1, categoryName: 'Electronics', description: 'Gadgets', active: true },
  { categoryId: 2, categoryName: 'Books', description: 'Reading', active: false }
];

async function render(api: Record<string, unknown>) {
  await TestBed.configureTestingModule({ imports: [CategoryListComponent], providers: [provideRouter([]), { provide: CategoryService, useValue: api }] }).compileComponents();
  const fixture = TestBed.createComponent(CategoryListComponent);
  fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges();
  return { fixture, cmp: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
}

describe('CategoryListComponent', () => {
  it('lists categories from the API with View / Edit links', async () => {
    const { el } = await render({ getCategories: () => of(cats) });
    expect(el.querySelectorAll('tbody tr').length).toBe(2);
    expect(el.textContent).toContain('Electronics');
    expect(el.textContent).toContain('Inactive');
    expect(el.querySelector('tbody tr a')?.getAttribute('href')).toBe('/categories/1');
  });

  it('filters by the search box', async () => {
    const { fixture, cmp, el } = await render({ getCategories: () => of(cats) });
    const input = el.querySelector('input.search') as HTMLInputElement;
    input.value = 'book';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
    expect(el.textContent).toContain('Books');
  });

  it('shows an empty state and an error state', async () => {
    expect((await render({ getCategories: () => of([]) })).el.textContent).toContain('No categories found');
    TestBed.resetTestingModule();
    expect((await render({ getCategories: () => throwError(() => ({ status: 0 })) })).el.textContent).toContain('Could not load categories');
  });

  it('deletes after confirmation and reloads; shows the server error otherwise', async () => {
    const deleteCategory = vi.fn().mockReturnValue(of(null));
    const getCategories = vi.fn().mockReturnValue(of(cats));
    const { cmp } = await render({ getCategories, deleteCategory });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    cmp.remove(cats[0]);
    expect(deleteCategory).toHaveBeenCalledWith(1);
    expect(getCategories).toHaveBeenCalledTimes(2);
    expect(cmp.message).toContain('deleted');
    deleteCategory.mockReturnValue(throwError(() => ({ error: { error: 'Category is used by products' } })));
    cmp.remove(cats[1]);
    expect(cmp.error).toBe('Category is used by products');
  });

  it('does nothing when the confirmation is cancelled', async () => {
    const deleteCategory = vi.fn();
    const { cmp } = await render({ getCategories: () => of(cats), deleteCategory });
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    cmp.remove(cats[0]);
    expect(deleteCategory).not.toHaveBeenCalled();
  });
});
