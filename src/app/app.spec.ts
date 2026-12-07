import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { ConnectivityService } from './core/connectivity.service';
import { SITE } from './core/site-info';

const KEY = 'rc_session';

function sessionFor(role: 'CUSTOMER' | 'ADMIN'): string {
  return JSON.stringify({
    token: 't',
    email: 'kasun@example.com',
    role,
    expiresAt: Date.now() + 60_000,
  });
}

describe('App shell', () => {
  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  function render() {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('shows the site name and the log in and register links to a visitor', () => {
    const { el } = render();

    expect(el.textContent).toContain(SITE.name);
    expect(el.querySelector('a[href="/login"]')).not.toBeNull();
    expect(el.querySelector('a[href="/register"]')).not.toBeNull();
    expect(el.textContent).not.toContain('Log out');
  });

  it('shows the email, the customer link and log out for a logged in customer', () => {
    sessionStorage.setItem(KEY, sessionFor('CUSTOMER'));
    const { el } = render();

    expect(el.textContent).toContain('kasun@example.com');
    expect(el.textContent).toContain('Log out');
    expect(el.querySelector('a[href="/account"]')).not.toBeNull();
    expect(el.querySelector('a[href="/admin"]')).toBeNull();
    expect(el.querySelector('a[href="/login"]')).toBeNull();
  });

  it('shows the admin link, not the customer link, for an admin', () => {
    sessionStorage.setItem(KEY, sessionFor('ADMIN'));
    const { el } = render();

    expect(el.querySelector('a[href="/admin"]')).not.toBeNull();
    expect(el.querySelector('a[href="/account"]')).toBeNull();
  });

  it('warns when the server cannot be reached', () => {
    const { fixture, el } = render();
    expect(el.textContent).not.toContain('We cannot reach the server');

    TestBed.inject(ConnectivityService).serverUnreachable.set(true);
    fixture.detectChanges();

    expect(el.textContent).toContain('We cannot reach the server');
  });

  it('tells the visitor the demo server is waking up when a request is slow', () => {
    const { fixture, el } = render();
    expect(el.textContent).not.toContain('Waking up the demo server');
    TestBed.inject(ConnectivityService).markSlow();
    fixture.detectChanges();
    expect(el.textContent).toContain('Waking up the demo server');
  });
});
