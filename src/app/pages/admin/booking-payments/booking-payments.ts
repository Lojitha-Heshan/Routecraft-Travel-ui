import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { AdminService } from '../../../core/admin.service';
import { todayIso } from '../../../core/date-utils';
import {
  PAYMENT_METHOD_LABEL,
  PAYMENT_METHODS,
  PAYMENT_STATUS_LABEL,
  PAYMENT_TYPE_LABEL,
  PAYMENT_TYPES,
} from '../../../core/labels';
import { AdminPaymentSummary, PaymentPayload } from '../../../core/models/admin';
import { PaymentMethod, PaymentType } from '../../../core/models/booking';

const notFuture: ValidatorFn = (control) => {
  const value = control.value as string;
  return !value || value <= todayIso() ? null : { future: true };
};

@Component({
  selector: 'app-booking-payments',
  imports: [ReactiveFormsModule, DatePipe, DecimalPipe],
  templateUrl: './booking-payments.html',
  styleUrl: './booking-payments.css',
})
export class BookingPayments implements OnInit {
  readonly bookingId = input.required<number>();
  readonly canRecord = input(true);

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly admin = inject(AdminService);

  protected readonly paymentTypes = PAYMENT_TYPES;
  protected readonly paymentMethods = PAYMENT_METHODS;
  protected readonly typeLabel = PAYMENT_TYPE_LABEL;
  protected readonly methodLabel = PAYMENT_METHOD_LABEL;
  protected readonly statusLabel = PAYMENT_STATUS_LABEL;
  protected readonly maxDate = todayIso();

  protected readonly summary = signal<AdminPaymentSummary | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly showForm = signal(false);
  protected readonly busy = signal(false);
  protected readonly errors = signal<string[]>([]);
  protected readonly notice = signal<string | null>(null);
  protected readonly voidId = signal<number | null>(null);
  protected readonly voidError = signal<string | null>(null);

  protected readonly voidReason = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(500)],
  });

  protected readonly rejectId = signal<number | null>(null);
  protected readonly claimError = signal<string | null>(null);
  protected readonly rejectReason = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(500)],
  });

  protected readonly form = this.fb.group({
    paymentType: ['DEPOSIT' as PaymentType, [Validators.required]],
    method: ['CASH' as PaymentMethod, [Validators.required]],
    amount: [null as number | null, [Validators.required, Validators.min(0.01)]],
    paidAt: [todayIso(), [Validators.required, notFuture]],
    referenceNo: ['', [Validators.maxLength(100)]],
    notes: ['', [Validators.maxLength(500)]],
  });

  constructor() {
    // a FINAL payment must clear the whole balance, so fill the amount in
    this.form.controls.paymentType.valueChanges.pipe(takeUntilDestroyed()).subscribe((type) => {
      if (type === 'FINAL') {
        this.form.controls.amount.setValue(this.summary()?.outstanding ?? null);
      }
    });
  }

  ngOnInit(): void {
    this.load();
  }

  protected openForm(type: PaymentType = 'DEPOSIT'): void {
    this.errors.set([]);
    this.notice.set(null);
    const outstanding = this.summary()?.outstanding ?? null;
    this.form.reset({
      paymentType: type,
      method: 'CASH',
      amount: type === 'FINAL' ? outstanding : null,
      paidAt: todayIso(),
      referenceNo: '',
      notes: '',
    });
    this.showForm.set(true);
  }

  protected closeForm(): void {
    this.showForm.set(false);
    this.errors.set([]);
  }

  protected record(): void {
    const s = this.summary();
    if (!s || this.busy()) {
      return;
    }
    this.errors.set([]);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    const amount = Math.round((v.amount ?? 0) * 100) / 100;
    const cents = Math.round(amount * 100);
    const outstandingCents = Math.round(s.outstanding * 100);

    if (cents > outstandingCents) {
      this.errors.set([
        `The amount is more than the outstanding balance (${s.currency} ${s.outstanding.toFixed(2)}).`,
      ]);
      return;
    }
    if (v.paymentType === 'FINAL' && cents !== outstandingCents) {
      this.errors.set(['A final payment must clear the full outstanding balance.']);
      return;
    }

    const payload: PaymentPayload = {
      paymentType: v.paymentType,
      method: v.method,
      amount,
      paidAt: v.paidAt,
      referenceNo: v.referenceNo.trim() || null,
      notes: v.notes.trim() || null,
    };

    this.busy.set(true);
    this.admin.recordPayment(this.bookingId(), payload).subscribe({
      next: () => {
        this.busy.set(false);
        this.showForm.set(false);
        this.notice.set('Payment recorded.');
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.errors.set(this.messages(err));
      },
    });
  }

  protected startVoid(id: number): void {
    this.voidReason.reset('');
    this.voidError.set(null);
    this.voidId.set(id);
  }

  protected cancelVoid(): void {
    this.voidId.set(null);
    this.voidError.set(null);
  }

  protected confirmVoid(): void {
    const id = this.voidId();
    if (id === null || this.busy()) {
      return;
    }
    if (this.voidReason.invalid) {
      this.voidReason.markAsTouched();
      return;
    }
    this.busy.set(true);
    this.voidError.set(null);
    this.admin.voidPayment(id, this.voidReason.value.trim()).subscribe({
      next: () => {
        this.busy.set(false);
        this.voidId.set(null);
        this.notice.set('Payment voided. It stays in the list for the record.');
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.voidError.set(this.messages(err)[0]);
      },
    });
  }

  private messages(err: HttpErrorResponse): string[] {
    const body = err.error as { message?: string; fieldErrors?: Record<string, string> } | null;
    if (err.status === 400 && body?.fieldErrors) {
      return Object.values(body.fieldErrors);
    }
    if (body?.message && [400, 404, 409].includes(err.status)) {
      return [body.message];
    }
    return ['Something went wrong. Please try again.'];
  }

  private load(): void {
    this.admin.paymentSummary(this.bookingId()).subscribe({
      next: (s) => {
        this.summary.set(s);
        this.loading.set(false);
        this.failed.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }
  protected confirmClaim(id: number): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.claimError.set(null);
    this.admin.confirmPayment(id).subscribe({
      next: () => {
        this.busy.set(false);
        this.notice.set('Payment confirmed and added to the total.');
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.claimError.set(this.messages(err)[0]);
      },
    });
  }

  protected startReject(id: number): void {
    this.rejectReason.reset('');
    this.claimError.set(null);
    this.rejectId.set(id);
  }

  protected cancelReject(): void {
    this.rejectId.set(null);
    this.claimError.set(null);
  }

  protected submitReject(): void {
    const id = this.rejectId();
    if (id === null || this.busy()) {
      return;
    }
    if (this.rejectReason.invalid) {
      this.rejectReason.markAsTouched();
      return;
    }
    this.busy.set(true);
    this.claimError.set(null);
    this.admin.rejectPayment(id, this.rejectReason.value.trim()).subscribe({
      next: () => {
        this.busy.set(false);
        this.rejectId.set(null);
        this.notice.set('The payment was rejected. The customer can see the reason.');
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.claimError.set(this.messages(err)[0]);
      },
    });
  }
}
