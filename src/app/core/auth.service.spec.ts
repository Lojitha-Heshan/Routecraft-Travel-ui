import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

const KEY = 'rc_session';

describe('AuthService', () => {
  let controller: HttpTestingController;

  function create(): AuthService {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    controller = TestBed.inject(HttpTestingController);
    return TestBed.inject(AuthService);
  }

  const loginResponse = (expiresInSeconds: number) => ({
    token: 'abc.def',
    tokenType: 'Bearer',
    expiresInSeconds,
    email: 'kasun@example.com',
    role: 'CUSTOMER',
  });

  beforeEach(() => sessionStorage.clear());
  afterEach(() => controller.verify());

  it('posts the credentials and keeps the session', () => {
    const service = create();
    service.login('kasun@example.com', 'Pass@1234').subscribe();

    const req = controller.expectOne('/api/v1/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'kasun@example.com', password: 'Pass@1234' });
    req.flush(loginResponse(3600));

    expect(service.isAuthenticated()).toBe(true);
    expect(service.role()).toBe('CUSTOMER');
    expect(service.getToken()).toBe('abc.def');
  });

  it('never stores the password', () => {
    const service = create();
    service.login('kasun@example.com', 'Pass@1234').subscribe();
    controller.expectOne('/api/v1/auth/login').flush(loginResponse(3600));

    expect(sessionStorage.getItem(KEY)).not.toContain('Pass@1234');
  });

  it('drops an expired session', () => {
    const service = create();
    service.login('kasun@example.com', 'Pass@1234').subscribe();
    controller.expectOne('/api/v1/auth/login').flush(loginResponse(-5));

    expect(service.getToken()).toBeNull();
    expect(service.isLoggedIn()).toBe(false);
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });

  it('logs out', () => {
    const service = create();
    service.login('kasun@example.com', 'Pass@1234').subscribe();
    controller.expectOne('/api/v1/auth/login').flush(loginResponse(3600));

    service.logout();

    expect(service.isLoggedIn()).toBe(false);
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });

  it('restores a valid session after a page reload', () => {
    sessionStorage.setItem(
      KEY,
      JSON.stringify({ token: 't', email: 'a@b.c', role: 'ADMIN', expiresAt: Date.now() + 60_000 }),
    );
    const service = create();

    expect(service.isAuthenticated()).toBe(true);
    expect(service.isAdmin()).toBe(true);
  });

  const badSessions = [
    'not json at all',
    '{"token":123}',
    JSON.stringify({
      token: 't',
      email: 'a@b.c',
      role: 'SUPERUSER',
      expiresAt: Date.now() + 60_000,
    }),
    JSON.stringify({ token: 't', email: 'a@b.c', role: 'ADMIN', expiresAt: Date.now() - 1 }),
  ];

  for (const value of badSessions) {
    it(`ignores a bad stored session: ${value.slice(0, 32)}`, () => {
      sessionStorage.setItem(KEY, value);
      const service = create();

      expect(service.isAuthenticated()).toBe(false);
    });
  }

  it('sends admins and customers to different landing pages', () => {
    const service = create();

    expect(service.landingPath('ADMIN')).toBe('/admin');
    expect(service.landingPath('CUSTOMER')).toBe('/account');
  });
});
