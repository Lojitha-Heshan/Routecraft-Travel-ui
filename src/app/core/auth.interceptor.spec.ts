import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from './auth.interceptor';

@Component({ template: '' })
class Blank {}

const KEY = 'rc_session';

describe('authInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    sessionStorage.setItem(
      KEY,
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
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controller.verify());

  it('adds the bearer token to our own API calls', () => {
    http.get('/api/v1/bookings').subscribe();

    const req = controller.expectOne('/api/v1/bookings');
    expect(req.request.headers.get('Authorization')).toBe('Bearer tok123');
    req.flush([]);
  });

  it('does not send the token with login or register', () => {
    http.post('/api/v1/auth/login', {}).subscribe();

    const req = controller.expectOne('/api/v1/auth/login');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('never sends the token to another host', () => {
    http.get('https://example.com/api/v1/bookings').subscribe();

    const req = controller.expectOne('https://example.com/api/v1/bookings');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush([]);
  });

  it('clears the session when the API answers 401', () => {
    http.get('/api/v1/bookings').subscribe({ error: () => undefined });

    controller.expectOne('/api/v1/bookings').flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(sessionStorage.getItem(KEY)).toBeNull();
  });

  it('keeps the session when the login call itself answers 401', () => {
    http.post('/api/v1/auth/login', {}).subscribe({ error: () => undefined });

    controller
      .expectOne('/api/v1/auth/login')
      .flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(sessionStorage.getItem(KEY)).not.toBeNull();
  });
});
