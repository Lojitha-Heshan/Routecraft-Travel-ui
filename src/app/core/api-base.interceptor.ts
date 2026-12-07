import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_BASE_URL } from './api-base';

/** Sends our relative /api/ calls to the real backend address (empty in development). */
export const apiBaseInterceptor: HttpInterceptorFn = (req, next) => {
  const base = inject(API_BASE_URL);
  if (base && req.url.startsWith('/api/')) {
    return next(req.clone({ url: base.replace(/\/+$/, '') + req.url }));
  }
  return next(req);
};
