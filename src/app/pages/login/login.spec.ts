import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Login } from './login';

describe('Login', () => {
  function setup() {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(Login);
    const controller = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    return { fixture, controller, el: fixture.nativeElement as HTMLElement };
  }

  function fillAndSubmit(el: HTMLElement, email: string, password: string): void {
    const emailInput = el.querySelector<HTMLInputElement>('#email')!;
    const passwordInput = el.querySelector<HTMLInputElement>('#password')!;
    emailInput.value = email;
    emailInput.dispatchEvent(new Event('input'));
    passwordInput.value = password;
    passwordInput.dispatchEvent(new Event('input'));
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
  }

  it('does not call the API while the form is empty', () => {
    const { fixture, controller, el } = setup();

    fillAndSubmit(el, '', '');
    fixture.detectChanges();

    controller.expectNone('/api/v1/auth/login');
    expect(el.textContent).toContain('Enter a valid email address');
  });

  it('shows a plain message for a wrong password', () => {
    const { fixture, controller, el } = setup();

    fillAndSubmit(el, 'kasun@example.com', 'WrongPass1');
    controller
      .expectOne('/api/v1/auth/login')
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();

    expect(el.textContent).toContain('Invalid email or password.');
  });

  it('shows the server message when too many attempts were made', () => {
    const { fixture, controller, el } = setup();

    fillAndSubmit(el, 'kasun@example.com', 'WrongPass1');
    controller
      .expectOne('/api/v1/auth/login')
      .flush(
        { message: 'Too many attempts. Please try again in about 15 minute(s).' },
        { status: 429, statusText: 'Too Many Requests' },
      );
    fixture.detectChanges();

    expect(el.textContent).toContain('Too many attempts');
  });
});
