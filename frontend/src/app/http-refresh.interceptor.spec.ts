import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { REQUEST_TIMEOUT_MS, httpRefreshInterceptor } from './http-refresh.interceptor';

describe('httpRefreshInterceptor', () => {
  let http: HttpClient;
  let ctrl: HttpTestingController;
  let tick: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(withInterceptors([httpRefreshInterceptor])), provideHttpClientTesting()] });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
    tick = vi.spyOn(TestBed.inject(ApplicationRef), 'tick').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('re-renders the screen after a successful response, after the subscriber has run', async () => {
    let received: unknown = null;
    http.get('/ok').subscribe(v => received = v);
    ctrl.expectOne('/ok').flush({ a: 1 });
    await Promise.resolve();
    expect(received).toEqual({ a: 1 });
    expect(tick).toHaveBeenCalledTimes(1);
  });

  it('re-renders after an error response too, and the error still reaches the subscriber', async () => {
    let status = 0;
    http.get('/bad').subscribe({ error: e => status = e.status });
    ctrl.expectOne('/bad').flush({ error: 'nope' }, { status: 500, statusText: 'Server Error' });
    await Promise.resolve();
    expect(status).toBe(500);
    expect(tick).toHaveBeenCalledTimes(1);
  });

  it('fails a request that never answers, so a page cannot stay on "Loading" forever', () => {
    vi.useFakeTimers();
    try {
      let errorName = '';
      http.get('/slow').subscribe({ error: e => errorName = e.name });
      vi.advanceTimersByTime(REQUEST_TIMEOUT_MS + 10);
      expect(errorName).toBe('TimeoutError');
    } finally { vi.useRealTimers(); }
  });
});
