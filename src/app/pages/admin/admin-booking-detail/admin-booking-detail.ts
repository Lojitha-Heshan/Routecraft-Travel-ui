import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router'; // ← Router ekathu kala
import { forkJoin } from 'rxjs';
import { AdminService } from '../../../core/admin.service';
import { BookingService } from '../../../core/booking.service';
import {
  CHARGE_LABEL,
  SERVICE_LABEL,
  STATUS_INFO,
  TRIP_STATUS_LABEL, // ← TRIP_STATUS_LABEL ekathu kala
  adminQuotationBadge,
  adminQuotationLabel,
} from '../../../core/labels';
import { StatusHistoryEntry, Trip, Vehicle } from '../../../core/models/admin'; // ← Trip ekathu kala
import { Booking, BookingStatus, Quotation } from '../../../core/models/booking';
import { StatusBadge } from '../../../shared/status-badge';
import { BookingPayments } from '../booking-payments/booking-payments'; // ← aluth line
import { QuotationBuilder } from '../quotation-builder/quotation-builder';

type Panel = 'decline' | 'cancel' | 'quotation' | 'confirm' | null;

@Component({
  selector: 'app-admin-booking-detail',
  imports: [
    RouterLink,
    DatePipe,
    DecimalPipe,
    ReactiveFormsModule,
    StatusBadge,
    QuotationBuilder,
    BookingPayments,
  ], // ← BookingPayments ekathu kala
  templateUrl: './admin-booking-detail.html',
  styleUrl: './admin-booking-detail.css',
})
export class AdminBookingDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly bookingApi = inject(BookingService);
  private readonly admin = inject(AdminService);
  private readonly router = inject(Router);

  protected readonly serviceLabel = SERVICE_LABEL;
  protected readonly statusInfo = STATUS_INFO;
  protected readonly chargeLabel = CHARGE_LABEL;
  protected readonly quotationLabel = adminQuotationLabel;
  protected readonly quotationBadge = adminQuotationBadge;
  protected readonly tripStatus = TRIP_STATUS_LABEL;

  protected readonly booking = signal<Booking | null>(null);
  protected readonly quotations = signal<Quotation[]>([]);
  protected readonly history = signal<StatusHistoryEntry[]>([]);
  protected readonly vehicles = signal<Vehicle[]>([]);
  protected readonly vehiclesLoaded = signal(false);
  protected readonly trip = signal<Trip | null>(null);

  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly failed = signal(false);

  protected readonly panel = signal<Panel>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly sendConfirmId = signal<number | null>(null);

  protected readonly reason = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(500)],
  });
  protected readonly vehicleId = new FormControl<number | null>(null, [Validators.required]);
  private readonly selectedVehicleId = toSignal(this.vehicleId.valueChanges, {
    initialValue: null as number | null,
  });

  // what the admin may do (the server enforces the same rules)
  protected readonly accepted = computed(
    () => this.quotations().find((q) => q.status === 'ACCEPTED') ?? null,
  );
  protected readonly canStartReview = computed(() => this.booking()?.status === 'REQUESTED');
  protected readonly canDecline = computed(() =>
    ['REQUESTED', 'UNDER_REVIEW'].includes(this.booking()?.status ?? ''),
  );
  protected readonly canCancel = computed(() =>
    ['REQUESTED', 'UNDER_REVIEW', 'QUOTATION_SENT', 'CONFIRMED'].includes(
      this.booking()?.status ?? '',
    ),
  );
  protected readonly canQuote = computed(
    () =>
      ['REQUESTED', 'UNDER_REVIEW', 'QUOTATION_SENT'].includes(this.booking()?.status ?? '') &&
      this.accepted() === null,
  );
  protected readonly paymentsVisible = computed(() => {
    const status = this.booking()?.status;
    if (!status) return false;
    if (['CONFIRMED', 'IN_PROGRESS', 'COMPLETED'].includes(status)) return true;
    return ['QUOTATION_SENT', 'CANCELLED'].includes(status) && this.accepted() !== null;
  });

  protected readonly canConfirm = computed(
    () => this.booking()?.status === 'QUOTATION_SENT' && this.accepted() !== null,
  );
  protected readonly canCreateTrip = computed(
    // ← 5. aluth
    () => this.booking()?.status === 'CONFIRMED' && this.trip() === null,
  );

  protected readonly nextStep = computed(() => {
    const b = this.booking();
    if (!b) return '';
    switch (b.status) {
      case 'REQUESTED':
        return 'Review the request, then prepare a quotation.';
      case 'UNDER_REVIEW':
        return 'Check availability and prepare a quotation.';
      case 'QUOTATION_SENT':
        return this.accepted()
          ? 'The customer accepted. Choose a van to confirm this booking.'
          : 'Waiting for the customer to reply.';
      case 'CONFIRMED':
        return 'This booking is confirmed.';
      default:
        return 'No further action is needed.';
    }
  });

  protected readonly capacityWarning = computed(() => {
    const id = this.selectedVehicleId();
    const b = this.booking();
    if (id === null || !b) return null;
    const v = this.vehicles().find((x) => x.id === id);
    return v && v.passengerCapacity < b.passengerCount
      ? `This van seats ${v.passengerCapacity}, but the booking has ${b.passengerCount} passengers.`
      : null;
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

  protected open(panel: Exclude<Panel, null>): void {
    this.error.set(null);
    this.reason.reset('');
    this.vehicleId.reset(null);
    this.panel.set(panel);
    if (panel === 'confirm') {
      this.loadVehicles();
    }
  }

  protected close(): void {
    this.panel.set(null);
    this.error.set(null);
  }

  protected startReview(): void {
    this.runStatus('UNDER_REVIEW', null, 'Review started.');
  }

  protected submitReason(): void {
    const panel = this.panel();
    if ((panel !== 'decline' && panel !== 'cancel') || this.busy()) {
      return;
    }
    if (this.reason.invalid || !this.reason.value.trim()) {
      this.reason.markAsTouched();
      return;
    }
    this.runStatus(
      panel === 'decline' ? 'DECLINED' : 'CANCELLED',
      this.reason.value.trim(),
      panel === 'decline' ? 'The request was declined.' : 'The booking was cancelled.',
    );
  }

  protected confirmBooking(): void {
    if (this.busy()) {
      return;
    }
    const vehicleId = this.vehicleId.value;
    if (vehicleId === null) {
      this.vehicleId.markAsTouched();
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    this.admin.confirm(this.bookingId, vehicleId).subscribe({
      next: () => this.finish('Booking confirmed.'),
      error: (err: HttpErrorResponse) => this.fail(err),
    });
  }

  protected askSend(id: number): void {
    this.error.set(null);
    this.sendConfirmId.set(id);
  }

  protected sendQuotation(id: number): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    this.admin.sendQuotation(id).subscribe({
      next: () => {
        this.sendConfirmId.set(null);
        this.finish('Quotation sent to the customer.');
      },
      error: (err: HttpErrorResponse) => this.fail(err),
    });
  }

  protected onQuotationCreated(): void {
    this.panel.set(null);
    this.notice.set('Quotation saved as a draft. Send it to the customer when it is ready.');
    this.load(false);
  }

  private runStatus(status: BookingStatus, reason: string | null, message: string): void {
    this.busy.set(true);
    this.error.set(null);
    this.admin.changeStatus(this.bookingId, status, reason).subscribe({
      next: () => this.finish(message),
      error: (err: HttpErrorResponse) => this.fail(err),
    });
  }

  private finish(message: string): void {
    this.busy.set(false);
    this.panel.set(null);
    this.notice.set(message);
    this.load(false);
  }

  private fail(err: HttpErrorResponse): void {
    this.busy.set(false);
    const message = (err.error as { message?: string } | null)?.message;
    this.error.set(
      message && [400, 404, 409].includes(err.status)
        ? message
        : 'Something went wrong. Please try again.',
    );
    if (err.status === 409) {
      this.load(false);
    }
  }

  private loadVehicles(): void {
    this.vehiclesLoaded.set(false);
    this.admin.availableVehicles(this.bookingId).subscribe({
      next: (list) => {
        this.vehicles.set(list);
        this.vehiclesLoaded.set(true);
      },
      error: (err: HttpErrorResponse) => {
        this.vehicles.set([]);
        this.vehiclesLoaded.set(true);
        this.fail(err);
      },
    });
  }

  private load(showSpinner = true): void {
    if (showSpinner) {
      this.loading.set(true);
    }
    forkJoin({
      booking: this.bookingApi.get(this.bookingId),
      quotations: this.bookingApi.quotations(this.bookingId),
      history: this.admin.history(this.bookingId),
    }).subscribe({
      next: ({ booking, quotations, history }) => {
        this.booking.set(booking);
        this.quotations.set(quotations);
        this.history.set(history);
        this.loading.set(false);
        this.loadTrip(booking);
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
  protected createTrip(): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    this.admin.createTrip(this.bookingId).subscribe({
      next: (trip) => {
        this.busy.set(false);
        this.router.navigate(['/admin/trips', trip.id]);
      },
      error: (err: HttpErrorResponse) => this.fail(err),
    });
  }

  private loadTrip(booking: Booking): void {
    if (!['CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].includes(booking.status)) {
      this.trip.set(null);
      return;
    }
    this.admin.trips().subscribe({
      next: (list) => this.trip.set(list.find((t) => t.bookingId === booking.id) ?? null),
      error: () => this.trip.set(null),
    });
  }
}
