import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { BookingService } from '../../../core/booking.service';
import { todayIso } from '../../../core/date-utils';
import { errorMessages } from '../../../core/http-errors';
import {
  PAYMENT_METHOD_LABEL,
  PAYMENT_METHODS,
  PAYMENT_STATUS_LABEL,
  PAYMENT_TYPE_LABEL,
} from '../../../core/labels';
import {
  BookingStatus,
  PaymentClaimPayload,
  PaymentMethod,
  PaymentSummary,
} from '../../../core/models/booking';
import { SITE } from '../../../core/site-info';

const notFuture: ValidatorFn = (control) => {
  const value = control.value as string;
  return !value || value <= todayIso() ? null : { future: true };
};

@Component({
  selector: 'app-payments-card',
  imports: [ReactiveFormsModule, DatePipe, DecimalPipe],
  templateUrl: './payments-card.html',
  styleUrl: './payments-card.css',
})
export class PaymentsCard implements OnInit {
  readonly bookingId = input.required<number>();
  readonly bookingStatus = input.required<BookingStatus>();

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly api = inject(BookingService);

  protected readonly site = SITE;
  protected readonly methods = PAYMENT_METHODS;
  protected readonly methodLabel = PAYMENT_METHOD_LABEL;
  protected readonly typeLabel = PAYMENT_TYPE_LABEL;
  protected readonly statusLabel = PAYMENT_STATUS_LABEL;
  protected readonly maxDate = todayIso();

  protected readonly summary = signal<PaymentSummary | null>(null);
  protected readonly failed = signal(false);
  protected readonly showForm = signal(false);
  protected readonly busy = signal(false);
  protected readonly errors = signal<string[]>([]);
  protected readonly notice = signal<string | null>(null);
  protected readonly withdrawId = signal<number | null>(null);
  protected readonly withdrawError = signal<string | null>(null);

  protected readonly canClaim = computed(() => {
    const s = this.summary();
    return !!s && s.outstanding > 0 && this.bookingStatus() !== 'CANCELLED';
  });

  protected readonly form = this.fb.group({
    method: ['BANK_TRANSFER' as PaymentMethod, [Validators.required]],
    amount: [null as number | null, [Validators.required, Validators.min(0.01)]],
    paidAt: [todayIso(), [Validators.required, notFuture]],
    referenceNo: ['', [Validators.maxLength(100)]],
    note: ['', [Validators.maxLength(500)]],
  });

  ngOnInit(): void {
    this.load();
  }

  protected openForm(): void {
    this.errors.set([]);
    this.notice.set(null);
    this.form.reset({
      method: 'BANK_TRANSFER',
      amount: this.summary()?.outstanding ?? null,
      paidAt: todayIso(),
      referenceNo: '',
      note: '',
    });
    this.showForm.set(true);
  }

  protected closeForm(): void {
    this.showForm.set(false);
    this.errors.set([]);
  }

  protected submit(): void {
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
    if (Math.round(amount * 100) > Math.round(s.outstanding * 100)) {
      this.errors.set([
        `The amount is more than what is still owed (${s.currency} ${s.outstanding.toFixed(2)}).`,
      ]);
      return;
    }

    const payload: PaymentClaimPayload = {
      method: v.method,
      amount,
      paidAt: v.paidAt,
      referenceNo: v.referenceNo.trim() || null,
      note: v.note.trim() || null,
    };

    this.busy.set(true);
    this.api.claimPayment(this.bookingId(), payload).subscribe({
      next: () => {
        this.busy.set(false);
        this.showForm.set(false);
        this.notice.set('Thank you. We will confirm your payment as soon as we see it.');
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.errors.set(errorMessages(err));
      },
    });
  }

  protected askWithdraw(id: number): void {
    this.withdrawError.set(null);
    this.withdrawId.set(id);
  }

  protected cancelWithdraw(): void {
    this.withdrawId.set(null);
    this.withdrawError.set(null);
  }

  protected confirmWithdraw(): void {
    const id = this.withdrawId();
    if (id === null || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.api.withdrawClaim(id).subscribe({
      next: () => {
        this.busy.set(false);
        this.withdrawId.set(null);
        this.notice.set('You withdrew that payment.');
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.withdrawError.set(errorMessages(err)[0]);
      },
    });
  }

  private load(): void {
    this.api.payments(this.bookingId()).subscribe({
      next: (s) => {
        this.summary.set(s);
        this.failed.set(false);
      },
      error: () => this.failed.set(true),
    });
  }
}
