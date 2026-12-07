import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Component } from '@angular/core';
import { provideRouter } from '@angular/router';
import { API_BASE_URL } from './api-base';
import { apiBaseInterceptor } from './api-base.interceptor';
import { authInterceptor } from './auth.interceptor';

@Component({ template: '' })
class Blank {}

function setup(base: string) {
  sessionStorage.clear();
  sessionStorage.setItem(
    'rc_session',
    JSON.stringify({
      token: 'tok123',
      email: 'kasun@example.com',
      role: 'CUSTOMER',
      expiresAt: Date.now() + 60_000,
    }),
  );
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: '**', component: Blank }]),
      { provide: API_BASE_URL, useValue: base },
      // same order as app.config.ts: the base address is added last
      provideHttpClient(withInterceptors([authInterceptor, apiBaseInterceptor])),
      provideHttpClientTesting(),
    ],
  });
  return { http: TestBed.inject(HttpClient), controller: TestBed.inject(HttpTestingController) };
}

describe('apiBaseInterceptor', () => {
  it('sends our API calls to the backend address', () => {
    const { http, controller } = setup('https://api.example.com/');
    http.get('/api/v1/packages').subscribe();
    controller.expectOne('https://api.example.com/api/v1/packages').flush([]);
    controller.verify();
  });

  it('leaves the address alone when no base is configured (development proxy)', () => {
    const { http, controller } = setup('');
    http.get('/api/v1/packages').subscribe();
    controller.expectOne('/api/v1/packages').flush([]);
    controller.verify();
  });

  it('does not touch addresses that are not ours', () => {
    const { http, controller } = setup('https://api.example.com');
    http.get('https://other.example/api/v1/x').subscribe();
    controller.expectOne('https://other.example/api/v1/x').flush({});
    controller.verify();
  });

  it('still sends the token to our API after the address was rewritten', () => {
    const { http, controller } = setup('https://api.example.com');
    http.get('/api/v1/bookings').subscribe();
    const req = controller.expectOne('https://api.example.com/api/v1/bookings');
    expect(req.request.headers.get('Authorization')).toBe('Bearer tok123');
    req.flush([]);
    controller.verify();
  });

  it('never sends the token to another host', () => {
    const { http, controller } = setup('https://api.example.com');
    http.get('https://other.example/api/v1/bookings').subscribe();
    const req = controller.expectOne('https://other.example/api/v1/bookings');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush([]);
    controller.verify();
  });
});
