import { ApplicationRef, inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { finalize, tap, timeout } from 'rxjs';

/** A request that gets no answer after this long fails, so a page can never stay on "Loading" forever. */
export const REQUEST_TIMEOUT_MS = 30000;
/** Calls slower than this are written to the browser console (F12) to help find slow endpoints. */
export const SLOW_REQUEST_MS = 1500;

/**
 * Applied to every HttpClient call.
 * 1. timeout: turns a hung request into an error that every page already shows as a message.
 * 2. refresh: after each response or error the screen is re-rendered (ApplicationRef.tick), so loading
 *    flags, lists and buttons always update, whatever the zone / change-detection setup is.
 * 3. console diagnostics: failed calls and slow calls are logged with URL, status and time.
 */
export const httpRefreshInterceptor: HttpInterceptorFn = (req, next) => {
  const appRef = inject(ApplicationRef);
  const started = Date.now();
  return next(req).pipe(
    timeout(REQUEST_TIMEOUT_MS),
    tap({
      next: event => {
        const ms = Date.now() - started;
        if ((event as { type?: number }).type === 4 && ms > SLOW_REQUEST_MS) {
          console.warn(`[API slow] ${req.method} ${req.urlWithParams} took ${ms} ms`);
        }
      },
      error: err => console.error(`[API error] ${req.method} ${req.urlWithParams}`, err?.status ?? err?.name, err?.error ?? err?.message)
    }),
    finalize(() => queueMicrotask(() => appRef.tick()))
  );
};
