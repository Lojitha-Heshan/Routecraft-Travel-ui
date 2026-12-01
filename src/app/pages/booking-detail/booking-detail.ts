import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { BookingService } from '../../core/booking.service';
import {
  CHARGE_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
  PAYMENT_TYPE_LABEL,
  SERVICE_LABEL,
  STATUS_INFO,
  isQuotationExpired,
  quotationBadge,
  quotationLabel,
} from '../../core/labels';
import { Booking, PaymentSummary, Quotation } from '../../core/models/booking';
import { SITE } from '../../core/site-info';
import { StatusBadge } from '../../shared/status-badge';
import { PaymentsCard } from './payments-card/payments-card';

type ActionMode = 'accept' | 'decline';

@Component({
  selector: 'app-booking-detail',
  imports: [RouterLink, DatePipe, DecimalPipe, ReactiveFormsModule, StatusBadge, PaymentsCard],
  templateUrl: './booking-detail.html',
  styleUrl: './booking-detail.css',
})
export class BookingDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(BookingService);

  protected readonly site = SITE;
  protected readonly serviceLabel = SERVICE_LABEL;
  protected readonly statusInfo = STATUS_INFO;
  protected readonly chargeLabel = CHARGE_LABEL;
  protected readonly paymentType = PAYMENT_TYPE_LABEL;
  protected readonly paymentMethod = PAYMENT_METHOD_LABEL;
  protected readonly paymentStatus = PAYMENT_STATUS_LABEL;
  protected readonly quotationLabel = quotationLabel;
  protected readonly quotationBadge = quotationBadge;
  protected readonly isExpired = isQuotationExpired;

  protected readonly booking = signal<Booking | null>(null);
  protected readonly quotations = signal<Quotation[]>([]);
  protected readonly payments = signal<PaymentSummary | null>(null);
  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly failed = signal(false);

  protected readonly justSubmitted =
    (history.state as { justSubmitted?: boolean } | null)?.justSubmitted === true;
  protected readonly notice = signal<string | null>(null);

  protected readonly action = signal<{ id: number; mode: ActionMode } | null>(null);
  protected readonly acting = signal(false);
  protected readonly actionError = signal<string | null>(null);
  protected readonly reason = new FormControl('', {
    nonNullable: true,
    validators: [Validators.maxLength(500)],
  });

  private bookingId = 0;

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id < 1) {
      this.notFound.set(true);
      this.loading.set(false);
      return;
    }
    this.bookingId = id;
    this.load();
  }

  protected canRespond(q: Quotation): boolean {
    return (
      q.status === 'SENT' && !isQuotationExpired(q) && this.booking()?.status === 'QUOTATION_SENT'
    );
  }

  protected start(q: Quotation, mode: ActionMode): void {
    this.reason.reset('');
    this.actionError.set(null);
    this.action.set({ id: q.id, mode });
  }

  protected cancelAction(): void {
    this.action.set(null);
    this.actionError.set(null);
  }

  protected confirmAction(): void {
    const current = this.action();
    if (!current || this.acting()) {
      return;
    }
    if (this.reason.invalid) {
      this.reason.markAsTouched();
      return;
    }
    this.acting.set(true);
    this.actionError.set(null);

    const call =
      current.mode === 'accept'
        ? this.api.accept(current.id)
        : this.api.decline(current.id, this.reason.value.trim() || null);

    call.subscribe({
      next: () => {
        this.acting.set(false);
        this.action.set(null);
        this.notice.set(
          current.mode === 'accept'
            ? 'You accepted the quotation. We will confirm your booking shortly.'
            : 'You declined the quotation. We will review your request again.',
        );
        this.load(false);
      },
      error: (err: HttpErrorResponse) => {
        this.acting.set(false);
        const message = (err.error as { message?: string } | null)?.message;
        this.actionError.set(
          err.status === 409 && message
            ? message
            : 'We could not save your answer. Please try again.',
        );
        if (err.status === 409) {
          this.load(false);
        }
      },
    });
  }
  protected readonly showPayments = computed(
    () =>
      ['QUOTATION_SENT', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].includes(
        this.booking()?.status ?? '',
      ) && this.quotations().some((q) => q.status === 'ACCEPTED'),
  );

  private load(showSpinner = true): void {
    if (showSpinner) {
      this.loading.set(true);
    }
    forkJoin({
      booking: this.api.get(this.bookingId),
      quotations: this.api.quotations(this.bookingId),
    }).subscribe({
      next: ({ booking, quotations }) => {
        this.booking.set(booking);
        this.quotations.set(quotations);
        this.loading.set(false);

      },
      error: (err: HttpErrorResponse) => {
        if (err.status === 404) {
          this.notFound.set(true);
        } else {
          this.failed.set(true);
        }
        this.loading.set(false);
      },
    });
  }

  private loadPayments(booking: Booking): void {
    if (!['CONFIRMED', 'IN_PROGRESS', 'COMPLETED'].includes(booking.status)) {
      this.payments.set(null);
      return;
    }
    this.api.payments(booking.id).subscribe({
      next: (summary) => this.payments.set(summary),
      error: () => this.payments.set(null),
    });
  }
}
