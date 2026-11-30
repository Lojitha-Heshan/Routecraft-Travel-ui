import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  FormControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { BookingService } from '../../../core/booking.service';
import { toLocalInput } from '../../../core/date-utils';
import { FleetService } from '../../../core/fleet.service';
import { errorMessages } from '../../../core/http-errors';
import { VEHICLE_BADGE, VEHICLE_STATUS_LABEL, VEHICLE_STATUSES } from '../../../core/labels';
import { Vehicle, VehicleStatus } from '../../../core/models/admin';
import { VehiclePayload } from '../../../core/models/fleet';

type Panel = { mode: 'add' } | { mode: 'edit'; id: number } | null;

@Component({
  selector: 'app-admin-vehicles',
  imports: [ReactiveFormsModule, DecimalPipe],
  templateUrl: './admin-vehicles.html',
  styleUrl: './admin-vehicles.css',
})
export class AdminVehicles implements OnInit {
  private readonly fleet = inject(FleetService);
  private readonly bookings = inject(BookingService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly statuses = VEHICLE_STATUSES;
  protected readonly statusLabel = VEHICLE_STATUS_LABEL;
  protected readonly badge = VEHICLE_BADGE;
  private readonly maxYear = new Date().getFullYear() + 1;

  protected readonly vehicles = signal<Vehicle[]>([]);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly panel = signal<Panel>(null);
  protected readonly busy = signal(false);
  protected readonly errors = signal<string[]>([]);
  protected readonly notice = signal<string | null>(null);

  protected readonly statusVehicle = signal<Vehicle | null>(null);
  protected readonly statusControl = new FormControl<VehicleStatus | null>(null, [
    Validators.required,
  ]);
  private readonly pickedStatus = toSignal(this.statusControl.valueChanges, {
    initialValue: null as VehicleStatus | null,
  });
  protected readonly upcomingCount = signal(0);
  protected readonly warnsAboutBookings = computed(
    () =>
      ['MAINTENANCE', 'INACTIVE'].includes(this.pickedStatus() ?? '') && this.upcomingCount() > 0,
  );

  protected readonly form = this.fb.group({
    registrationNo: ['', [Validators.required, Validators.maxLength(20)]],
    make: ['', [Validators.required, Validators.maxLength(50)]],
    model: ['', [Validators.required, Validators.maxLength(50)]],
    manufactureYear: [
      new Date().getFullYear(),
      [Validators.required, Validators.min(1980), Validators.max(this.maxYear)],
    ],
    colour: ['', [Validators.maxLength(30)]],
    passengerCapacity: [9, [Validators.required, Validators.min(1), Validators.max(60)]],
    description: ['', [Validators.maxLength(5000)]],
  });

  ngOnInit(): void {
    this.load();
  }

  protected invalid(name: string): boolean {
    const c = this.form.get(name);
    return !!c && c.touched && c.invalid;
  }

  protected load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.fleet.vehicles().subscribe({
      next: (list) => {
        this.vehicles.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  protected openAdd(): void {
    this.reset();
    this.form.reset({
      registrationNo: '',
      make: '',
      model: '',
      manufactureYear: new Date().getFullYear(),
      colour: '',
      passengerCapacity: 9,
      description: '',
    });
    this.panel.set({ mode: 'add' });
  }

  protected openEdit(v: Vehicle): void {
    this.reset();
    this.form.reset({
      registrationNo: v.registrationNo,
      make: v.make,
      model: v.model,
      manufactureYear: v.manufactureYear,
      colour: v.colour ?? '',
      passengerCapacity: v.passengerCapacity,
      description: v.description ?? '',
    });
    this.panel.set({ mode: 'edit', id: v.id });
  }

  protected close(): void {
    this.panel.set(null);
    this.errors.set([]);
  }

  protected save(): void {
    const p = this.panel();
    if (!p || this.busy()) {
      return;
    }
    this.errors.set([]);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const payload: VehiclePayload = {
      registrationNo: v.registrationNo.trim().toUpperCase(),
      make: v.make.trim(),
      model: v.model.trim(),
      manufactureYear: v.manufactureYear,
      colour: v.colour.trim() || null,
      passengerCapacity: v.passengerCapacity,
      description: v.description.trim() || null,
    };

    this.busy.set(true);
    const call =
      p.mode === 'add'
        ? this.fleet.createVehicle(payload)
        : this.fleet.updateVehicle(p.id, payload);
    call.subscribe({
      next: () => {
        this.busy.set(false);
        this.panel.set(null);
        this.notice.set(p.mode === 'add' ? 'Van added.' : 'Van updated.');
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.errors.set(errorMessages(err));
      },
    });
  }

  protected openStatus(v: Vehicle): void {
    this.reset();
    this.statusVehicle.set(v);
    this.statusControl.setValue(v.status);
    this.upcomingCount.set(0);
    this.bookings.list().subscribe({
      next: (list) => {
        const now = toLocalInput(new Date());
        this.upcomingCount.set(
          list.filter(
            (b) =>
              b.vehicleId === v.id &&
              b.status === 'CONFIRMED' &&
              !!b.scheduledStart &&
              b.scheduledStart > now,
          ).length,
        );
      },
    });
  }

  protected closeStatus(): void {
    this.statusVehicle.set(null);
    this.errors.set([]);
  }

  protected saveStatus(): void {
    const v = this.statusVehicle();
    const status = this.statusControl.value;
    if (!v || this.busy()) {
      return;
    }
    if (status === null) {
      this.statusControl.markAsTouched();
      return;
    }
    this.busy.set(true);
    this.errors.set([]);
    this.fleet.setVehicleStatus(v.id, status).subscribe({
      next: () => {
        this.busy.set(false);
        this.statusVehicle.set(null);
        this.notice.set(
          `${v.registrationNo} is now ${VEHICLE_STATUS_LABEL[status].toLowerCase()}.`,
        );
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.errors.set(errorMessages(err));
      },
    });
  }

  private reset(): void {
    this.errors.set([]);
    this.notice.set(null);
    this.panel.set(null);
    this.statusVehicle.set(null);
  }
}
