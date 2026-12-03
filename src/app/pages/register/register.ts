import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { safeReturnUrl } from '../../core/safe-url';

type Field = 'fullName' | 'email' | 'phone' | 'password' | 'confirmPassword';

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirm = group.get('confirmPassword')?.value;
  return password === confirm ? null : { mismatch: true };
}

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');

  // limits match the backend (RegisterRequest + database column sizes)
  protected readonly form = this.fb.group(
    {
      fullName: ['', [Validators.required, Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
      phone: [
        '',
        [Validators.required, Validators.maxLength(20), Validators.pattern(/^[0-9+\-\s()]{7,20}$/)],
      ],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordsMatch },
  );

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected fieldError(name: Field): string | null {
    const control = this.form.controls[name];
    if (!(control.touched || control.dirty)) {
      return null;
    }
    const errors = control.errors;
    if (errors) {
      if (errors['server']) return errors['server'] as string;
      if (errors['required']) return 'This field is required.';
      if (errors['email']) return 'Enter a valid email address.';
      if (errors['minlength'])
        return `Use at least ${errors['minlength'].requiredLength} characters.`;
      if (errors['maxlength'])
        return `Use at most ${errors['maxlength'].requiredLength} characters.`;
      if (errors['pattern']) return 'Enter a valid phone number.';
    }
    if (name === 'confirmPassword' && this.form.hasError('mismatch')) {
      return 'Passwords do not match.';
    }
    return null;
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set(null);

    const value = this.form.getRawValue();
    const request = {
      fullName: value.fullName.trim(),
      email: value.email.trim(),
      phone: value.phone.trim(),
      password: value.password,
    };

    this.auth
      .register(request)
      .pipe(switchMap(() => this.auth.login(request.email, request.password)))
      .subscribe({
        next: (session) => {
          const target = safeReturnUrl(this.returnUrl) ?? this.auth.landingPath(session.role);
          this.router.navigateByUrl(target);
        },
        error: (err: HttpErrorResponse) => {
          this.submitting.set(false);
          this.handleError(err);
        },
      });
  }

  private handleError(err: HttpErrorResponse): void {
    const body = err.error as { message?: string; fieldErrors?: Record<string, string> } | null;

    if (err.status === 409) {
      this.errorMessage.set('An account with this email already exists. Try logging in instead.');
      return;
    }
    if (err.status === 429 && body?.message) {
      this.errorMessage.set(body.message);
      return;
    }
    if (err.status === 400 && body?.fieldErrors) {
      for (const [field, message] of Object.entries(body.fieldErrors)) {
        const control = this.form.get(field);
        if (control) {
          control.markAsTouched();
          control.setErrors({ server: message });
        }
      }
      this.errorMessage.set('Please correct the highlighted fields.');
      return;
    }
    if (err.status === 400 && body?.message) {
      this.errorMessage.set(body.message); // e.g. "Choose a less common password..."
      return;
    }
    this.errorMessage.set('Something went wrong. Please try again.');
  }
}
