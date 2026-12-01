import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AdminService } from '../../../core/admin.service';
import { TRIP_BADGE, TRIP_STATUS_LABEL } from '../../../core/labels';
import { AdminPaymentSummary, Driver, Trip, TripStatus } from '../../../core/models/admin';
import { TripExpenses } from '../trip-expenses/trip-expenses';

type Panel = 'start' | 'complete' | null;

@Component({
  selector: 'app-admin-trip-detail',
  imports: [RouterLink, DatePipe, DecimalPipe, ReactiveFormsModule, TripExpenses],
  templateUrl: './admin-trip-detail.html',
  styleUrl: './admin-trip-detail.css',
})
export class AdminTripDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly admin = inject(AdminService);

  protected readonly tripStatus = TRIP_STATUS_LABEL;
  protected readonly tripBadge = TRIP_BADGE;

  protected readonly trip = signal<Trip | null>(null);
  protected readonly drivers = signal<Driver[]>([]);
  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly failed = signal(false);

  protected readonly payments = signal<AdminPaymentSummary | null>(null);
  protected readonly acknowledge = new FormControl(false, { nonNullable: true });
  protected readonly owes = computed(() => (this.payments()?.outstanding ?? 0) > 0);

  protected readonly panel = signal<Panel>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);

  protected readonly waitingClaims = computed(
    () => this.payments()?.payments.filter((p) => p.status === 'PENDING').length ?? 0,
  );

  protected readonly driverId = new FormControl<number | null>(null, [Validators.required]);
  protected readonly notes = new FormControl('', {
    nonNullable: true,
    validators: [Validators.maxLength(1000)],
  });

  protected readonly canAssign = computed(() =>
    ['PLANNED', 'READY'].includes(this.trip()?.status ?? ''),
  );

  protected readonly nextStep = computed(() => {
    const t = this.trip();
    if (!t) return '';
    switch (t.status) {
      case 'PLANNED':
        return t.driverName
          ? 'Mark the trip ready when everything is prepared.'
          : 'Assign a driver, then mark the trip ready.';
      case 'READY':
        return 'Start the trip when the van leaves.';
      case 'IN_PROGRESS':
        return 'Record expenses as they happen. Complete the trip when it ends.';
      case 'COMPLETED':
        return 'The trip is complete. Check the expenses and the payments.';
      default:
        return 'This trip was cancelled.';
    }
  });

  private tripId = 0;
  private driversLoaded = false;

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id < 1) {
      this.notFound.set(true);
      this.loading.set(false);
      return;
    }
    this.tripId = id;
    this.load();
  }

  protected assignDriver(): void {
    const id = this.driverId.value;
    if (id === null) {
      this.driverId.markAsTouched();
      return;
    }
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    this.admin.assignDriver(this.tripId, id).subscribe({
      next: () => this.finish('Driver assigned.'),
      error: (err: HttpErrorResponse) => this.fail(err),
    });
  }

  protected markReady(): void {
    this.runStatus('READY', null, 'The trip is ready.');
  }

  protected open(panel: 'start' | 'complete'): void {
    this.error.set(null);
    this.notes.reset('');
    this.acknowledge.setValue(false);
    this.panel.set(panel);
  }

  protected close(): void {
    this.panel.set(null);
    this.error.set(null);
  }

  protected confirmPanel(): void {
    const panel = this.panel();
    if (this.busy()) {
      return;
    }
    if (panel === 'start') {
      this.runStatus('IN_PROGRESS', null, 'The trip has started.');
    } else if (panel === 'complete') {
      if (this.notes.invalid) {
        this.notes.markAsTouched();
        return;
      }
      if (this.owes() && !this.acknowledge.value) {
        this.error.set(
          'Tick the box to confirm you want to complete the trip while a balance is unpaid.',
        );
        return;
      }
      this.runStatus('COMPLETED', this.notes.value.trim() || null, 'The trip is complete.');
    }
  }

  private runStatus(status: TripStatus, notes: string | null, message: string): void {
    this.busy.set(true);
    this.error.set(null);
    this.admin.changeTripStatus(this.tripId, status, notes).subscribe({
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

  private load(showSpinner = true): void {
    if (showSpinner) {
      this.loading.set(true);
    }
    this.admin.trip(this.tripId).subscribe({
      next: (trip) => {
        this.trip.set(trip);
        this.driverId.setValue(trip.driverId);
        this.loading.set(false);
        this.loadPayments(trip);
        if (this.canAssign() && !this.driversLoaded) {
          this.loadDrivers();
        }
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

  private loadDrivers(): void {
    this.driversLoaded = true;
    this.admin.drivers().subscribe({
      next: (list) => this.drivers.set(list.filter((d) => d.active)),
      error: () => this.drivers.set([]),
    });
  }

  private loadPayments(trip: Trip): void {
    if (!['READY', 'IN_PROGRESS', 'COMPLETED'].includes(trip.status)) {
      this.payments.set(null);
      return;
    }
    this.admin.paymentSummary(trip.bookingId).subscribe({
      next: (s) => this.payments.set(s),
      error: () => this.payments.set(null),
    });
  }
}
