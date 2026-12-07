import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [App], providers: [provideRouter([])] }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders the brand and the Catalogue / Orders / New order navigation', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.brand')?.textContent).toContain('E-Commerce');
    const links = Array.from(el.querySelectorAll('nav a')).map(a => a.textContent?.trim());
    expect(links.some(t => t?.includes('Catalogue'))).toBe(true);
    expect(links.some(t => t?.includes('Orders'))).toBe(true);
    expect(links.some(t => t?.includes('New order'))).toBe(true);
  });
});
