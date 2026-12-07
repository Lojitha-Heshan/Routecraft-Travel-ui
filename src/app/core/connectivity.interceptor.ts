import {
  HttpErrorResponse,
  HttpEvent,
  HttpInterceptorFn,
  HttpResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, finalize, tap, throwError } from 'rxjs';
import { ConnectivityService, SLOW_AFTER_MS } from './connectivity.service';

const UNREACHABLE = [0, 502, 503, 504];

export const connectivityInterceptor: HttpInterceptorFn = (req, next) => {
  const connectivity = inject(ConnectivityService);
  const slowAfter = inject(SLOW_AFTER_MS);
  const isApi = req.url.startsWith('/api/');
  let slowTimer: ReturnType<typeof setTimeout> | undefined;
  let markedSlow = false;

  if (isApi) {
    slowTimer = setTimeout(() => {
      markedSlow = true;
      connectivity.markSlow();
    }, slowAfter);
  }

  return next(req).pipe(
    tap((event: HttpEvent<unknown>) => {
      if (isApi && event instanceof HttpResponse) {
        connectivity.serverUnreachable.set(false);
      }
    }),
    catchError((error: unknown) => {
      if (isApi && error instanceof HttpErrorResponse) {
        // any real answer from the server (even 4xx / 500) means it is reachable
        connectivity.serverUnreachable.set(UNREACHABLE.includes(error.status));
      }
      return throwError(() => error);
    }),
    finalize(() => {
      if (slowTimer) {
        clearTimeout(slowTimer);
      }
      if (markedSlow) {
        connectivity.markFinished();
      }
    }),
  );
};
