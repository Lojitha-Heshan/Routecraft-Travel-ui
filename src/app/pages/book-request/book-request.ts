import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { BookingService } from '../../core/booking.service';
import { toLocalInput, withSeconds } from '../../core/date-utils';
import { SERVICE_TYPES } from '../../core/labels';
import { BookingRequestPayload, ServiceType } from '../../core/models/booking';
import { TourPackage } from '../../core/models/tour-package';
import { TourPackageService } from '../../core/tour-package.service';

// Added for preview mode feature toggle banner
import { environment } from '../../../environments/environment';
import { BookingPausedBanner } from '../../shared/booking-paused-banner';

const MAX_STOPS = 10;

const futureDateTime: ValidatorFn = (control) => {
  const value = control.value as string;
  if (!value) {
    return null;
  }
  return new Date(value).getTime() > Date.now() ? null : { past: true };
};

const returnAfterPickup: ValidatorFn = (group) => {
  const pickup = group.get('pickupDateTime')?.value as string;
  const back = group.get('returnDateTime')?.value as string;
  if (!pickup || !back) {
    return null;
  }
  return new Date(back).getTime() > new Date(pickup).getTime()
    ? null
    : { returnBeforePickup: true };
};

type FieldName =
  | 'serviceType'
  | 'pickupDateTime'
  | 'pickupLocation'
  | 'returnDateTime'
  | 'passengerCount'
  | 'notes';

@Component({
  selector: 'app-book-request',
  // Added BookingPausedBanner to standalone component imports
  imports: [ReactiveFormsModule, DecimalPipe, BookingPausedBanner],
  templateUrl: './book-request.html',
  styleUrl: './book-request.css',
})
export class BookRequest implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly bookings = inject(BookingService);
  private readonly packageApi = inject(TourPackageService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  // Feature flag to pause online booking submissions during platform updates / preview mode
  protected readonly bookingsPaused = environment.bookingsPaused;

  protected readonly serviceTypes = SERVICE_TYPES;
  protected readonly maxStops = MAX_STOPS;
  protected readonly minDateTime = toLocalInput(new Date());

  protected readonly pkg = signal<TourPackage | null>(null);
  protected readonly packageNotice = signal<string | null>(null);
  protected readonly submitting = signal(false);
  protected readonly errors = signal<string[]>([]);
  protected readonly stopsError = signal(false);

  // limits match the backend (BookingRequest)
  protected readonly form = this.fb.group(
    {
      serviceType: ['' as ServiceType | '', [Validators.required]],
      pickupDateTime: ['', [Validators.required, futureDateTime]],
      pickupLocation: ['', [Validators.required, Validators.maxLength(200)]],
      destinations: this.fb.array([this.stop()]),
      returnDateTime: [''],
      passengerCount: [1, [Validators.required, Validators.min(1), Validators.max(50)]],
      notes: ['', [Validators.maxLength(1000)]],
    },
    { validators: returnAfterPickup },
  );

  protected get destinations() {
    return this.form.controls.destinations;
  }

  ngOnInit(): void {
    const raw = this.route.snapshot.queryParamMap.get('packageId');
    const id = raw ? Number(raw) : NaN;
    if (!Number.isInteger(id) || id < 1) {
      return;
    }
    this.packageApi.getById(id).subscribe({
      next: (p) => {
        this.pkg.set(p);
        if (!this.form.controls.serviceType.value) {
          this.form.controls.serviceType.setValue(p.durationDays > 1 ? 'MULTI_DAY' : 'DAY_HIRE');
        }
        this.setStops(p.destinations.slice(0, MAX_STOPS));
      },
      error: () =>
        this.packageNotice.set(
          'That package is no longer available. You can still send a request for your own route.',
        ),
    });
  }

  protected addStop(): void {
    if (this.destinations.length < MAX_STOPS) {
      this.destinations.push(this.stop());
    }
  }

  protected removeStop(index: number): void {
    if (this.destinations.length > 1) {
      this.destinations.removeAt(index);
    }
  }

  protected removePackage(): void {
    this.pkg.set(null);
  }

  protected fieldError(name: FieldName): string | null {
    const control = this.form.controls[name];
    if (!control.touched) {
      return null;
    }
    const e = control.errors;
    if (e) {
      if (e['required']) return 'This field is required.';
      if (e['past']) return 'Choose a time in the future.';
      if (e['maxlength']) return `Use at most ${e['maxlength'].requiredLength} characters.`;
      if (e['min'] || e['max']) return 'Enter between 1 and 50 passengers.';
    }
    if (name === 'returnDateTime' && this.form.hasError('returnBeforePickup')) {
      return 'The return time must be after the pickup time.';
    }
    return null;
  }

  protected submit(): void {
    // Guard against submission when online bookings are temporarily paused
    if (this.bookingsPaused || this.submitting()) {
      return;
    }
    this.errors.set([]);

    const stops = this.destinations.controls.map((c) => c.value.trim()).filter((s) => s.length > 0);
    this.stopsError.set(stops.length === 0 && this.pkg() === null);

    if (this.form.invalid || this.stopsError()) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    const payload: BookingRequestPayload = {
      serviceType: v.serviceType as ServiceType,
      pickupDateTime: withSeconds(v.pickupDateTime),
      pickupLocation: v.pickupLocation.trim(),
      destinations: stops,
      returnDateTime: v.returnDateTime ? withSeconds(v.returnDateTime) : null,
      passengerCount: v.passengerCount,
      notes: v.notes.trim() || null,
      packageId: this.pkg()?.id ?? null,
    };

    this.submitting.set(true);
    this.bookings.create(payload).subscribe({
      next: (booking) =>
        this.router.navigate(['/account/bookings', booking.id], { state: { justSubmitted: true } }),
      error: (err: HttpErrorResponse) => {
        this.submitting.set(false);
        this.showError(err);
      },
    });
  }

  private showError(err: HttpErrorResponse): void {
    const body = err.error as { message?: string; fieldErrors?: Record<string, string> } | null;
    if (err.status === 400 && body?.fieldErrors) {
      this.errors.set(Object.values(body.fieldErrors));
    } else if ((err.status === 400 || err.status === 404) && body?.message) {
      this.errors.set([body.message]);
    } else if (err.status === 403) {
      this.errors.set(['Only customer accounts can send booking requests.']);
    } else if (err.status === 503 && body?.message) {
      // Display backend maintenance/paused message if API returns 503 Service Unavailable
      this.errors.set([body.message]);
    } else {
      this.errors.set(['Something went wrong. Please try again.']);
    }
  }

  private setStops(list: string[]): void {
    this.destinations.clear();
    (list.length > 0 ? list : ['']).forEach((s) => this.destinations.push(this.stop(s)));
  }

  private stop(value = '') {
    return this.fb.control(value, [Validators.maxLength(150)]);
  }
}
