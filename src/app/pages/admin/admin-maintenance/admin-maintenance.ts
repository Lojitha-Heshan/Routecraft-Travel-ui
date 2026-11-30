import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { forkJoin } from 'rxjs';
import { todayIso, toLocalInput, withSeconds } from '../../../core/date-utils';
import { FleetService } from '../../../core/fleet.service';
import { errorMessages } from '../../../core/http-errors';
import {
  DUE_REASON,
  MAINTENANCE_STATUS_BADGE,
  MAINTENANCE_STATUS_LABEL,
  MAINTENANCE_TYPE_LABEL,
  MAINTENANCE_TYPES,
} from '../../../core/labels';
import { Vehicle } from '../../../core/models/admin';
import {
  CompleteMaintenancePayload,
  MaintenanceDue,
  MaintenancePayload,
  MaintenanceRecord,
  MaintenanceType,
} from '../../../core/models/fleet';

const notPast: ValidatorFn = (c) => {
  const v = c.value as string;
  return !v || v >= todayIso() ? null : { past: true };
};

const notFuture: ValidatorFn = (c) => {
  const v = c.value as string;
  return !v || v <= todayIso() ? null : { future: true };
};

const downtimePair: ValidatorFn = (g) => {
  const start = g.get('downtimeStart')?.value as string;
  const end = g.get('downtimeEnd')?.value as string;
  if (!start && !end) return null;
  if (!start || !end) return { downtimeIncomplete: true };
  return new Date(end).getTime() > new Date(start).getTime() ? null : { downtimeOrder: true };
};

@Component({
  selector: 'app-admin-maintenance',
  imports: [ReactiveFormsModule, DatePipe, DecimalPipe],
  templateUrl: './admin-maintenance.html',
  styleUrl: './admin-maintenance.css',
})
export class AdminMaintenance implements OnInit {
  private readonly fleet = inject(FleetService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly types = MAINTENANCE_TYPES;
  protected readonly typeLabel = MAINTENANCE_TYPE_LABEL;
  protected readonly statusLabel = MAINTENANCE_STATUS_LABEL;
  protected readonly statusBadge = MAINTENANCE_STATUS_BADGE;
  protected readonly dueInfo = DUE_REASON;
  protected readonly today = todayIso();
  protected readonly minDateTime = toLocalInput(new Date());

  protected readonly vehicles = signal<Vehicle[]>([]);
  protected readonly records = signal<MaintenanceRecord[]>([]);
  protected readonly due = signal<MaintenanceDue[]>([]);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);

  protected readonly showForm = signal(false);
  protected readonly busy = signal(false);
  protected readonly errors = signal<string[]>([]);
  protected readonly notice = signal<string | null>(null);

  protected readonly completeId = signal<number | null>(null);
  protected readonly cancelId = signal<number | null>(null);
  protected readonly actionError = signal<string | null>(null);

  protected readonly completeRecord = computed(
    () => this.records().find((r) => r.id === this.completeId()) ?? null,
  );
  protected readonly cancelRecord = computed(
    () => this.records().find((r) => r.id === this.cancelId()) ?? null,
  );

  protected readonly vehicleFilter = new FormControl<number | null>(null);

  protected readonly scheduleForm = this.fb.group(
    {
      vehicleId: [null as number | null, [Validators.required]],
      maintenanceType: ['ROUTINE_SERVICE' as MaintenanceType, [Validators.required]],
      scheduledDate: ['', [Validators.required, notPast]],
      dueMileageKm: [null as number | null, [Validators.min(0)]],
      downtimeStart: [''],
      downtimeEnd: [''],
      provider: ['', [Validators.maxLength(150)]],
      notes: ['', [Validators.maxLength(1000)]],
    },
    { validators: downtimePair },
  );

  protected readonly completeForm = this.fb.group({
    completedDate: [todayIso(), [Validators.required, notFuture]],
    mileageKm: [null as number | null, [Validators.required, Validators.min(0)]],
    cost: [null as number | null, [Validators.required, Validators.min(0)]],
    provider: ['', [Validators.maxLength(150)]],
    notes: ['', [Validators.maxLength(1000)]],
  });

  constructor() {
    this.vehicleFilter.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.loadRecords());
  }

  ngOnInit(): void {
    this.loadAll();
  }

  protected invalid(form: 'schedule' | 'complete', name: string): boolean {
    const c = form === 'schedule' ? this.scheduleForm.get(name) : this.completeForm.get(name);
    return !!c && c.touched && c.invalid;
  }

  protected odometerOf(vehicleId: number): number | null {
    return this.vehicles().find((v) => v.id === vehicleId)?.odometerKm ?? null;
  }

  protected loadAll(): void {
    this.loading.set(true);
    this.failed.set(false);
    forkJoin({
      vehicles: this.fleet.vehicles(),
      records: this.fleet.maintenance(this.vehicleFilter.value),
      due: this.fleet.maintenanceDue(14),
    }).subscribe({
      next: ({ vehicles, records, due }) => {
        this.vehicles.set(vehicles);
        this.records.set(records);
        this.due.set(due);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  protected openForm(): void {
    this.errors.set([]);
    this.notice.set(null);
    this.closeActions();
    this.scheduleForm.reset({
      vehicleId: null,
      maintenanceType: 'ROUTINE_SERVICE',
      scheduledDate: '',
      dueMileageKm: null,
      downtimeStart: '',
      downtimeEnd: '',
      provider: '',
      notes: '',
    });
    this.showForm.set(true);
  }

  protected closeForm(): void {
    this.showForm.set(false);
    this.errors.set([]);
  }

  protected schedule(): void {
    if (this.busy()) {
      return;
    }
    this.errors.set([]);
    if (this.scheduleForm.invalid) {
      this.scheduleForm.markAllAsTouched();
      return;
    }
    const v = this.scheduleForm.getRawValue();
    const payload: MaintenancePayload = {
      vehicleId: v.vehicleId as number,
      maintenanceType: v.maintenanceType,
      scheduledDate: v.scheduledDate,
      dueMileageKm: v.dueMileageKm,
      downtimeStart: v.downtimeStart ? withSeconds(v.downtimeStart) : null,
      downtimeEnd: v.downtimeEnd ? withSeconds(v.downtimeEnd) : null,
      provider: v.provider.trim() || null,
      notes: v.notes.trim() || null,
    };

    this.busy.set(true);
    this.fleet.scheduleMaintenance(payload).subscribe({
      next: () => {
        this.busy.set(false);
        this.showForm.set(false);
        this.notice.set('Maintenance scheduled.');
        this.loadAll();
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.errors.set(errorMessages(err));
      },
    });
  }

  protected openComplete(r: MaintenanceRecord): void {
    this.closeActions();
    this.showForm.set(false);
    this.notice.set(null);
    this.completeForm.reset({
      completedDate: todayIso(),
      mileageKm: null,
      cost: null,
      provider: r.provider ?? '',
      notes: '',
    });
    this.completeId.set(r.id);
  }

  protected submitComplete(): void {
    const id = this.completeId();
    if (id === null || this.busy()) {
      return;
    }
    this.actionError.set(null);
    if (this.completeForm.invalid) {
      this.completeForm.markAllAsTouched();
      return;
    }
    const v = this.completeForm.getRawValue();
    const payload: CompleteMaintenancePayload = {
      completedDate: v.completedDate,
      mileageKm: v.mileageKm as number,
      cost: Math.round((v.cost ?? 0) * 100) / 100,
      provider: v.provider.trim() || null,
      notes: v.notes.trim() || null,
    };
    this.busy.set(true);
    this.fleet.completeMaintenance(id, payload).subscribe({
      next: () => {
        this.busy.set(false);
        this.completeId.set(null);
        this.notice.set('Maintenance completed. The odometer reading was updated.');
        this.loadAll();
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.actionError.set(errorMessages(err)[0]);
      },
    });
  }

  protected openCancel(r: MaintenanceRecord): void {
    this.closeActions();
    this.showForm.set(false);
    this.notice.set(null);
    this.cancelId.set(r.id);
  }

  protected confirmCancel(): void {
    const id = this.cancelId();
    if (id === null || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.actionError.set(null);
    this.fleet.cancelMaintenance(id).subscribe({
      next: () => {
        this.busy.set(false);
        this.cancelId.set(null);
        this.notice.set('Maintenance cancelled.');
        this.loadAll();
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.actionError.set(errorMessages(err)[0]);
      },
    });
  }

  protected closeActions(): void {
    this.completeId.set(null);
    this.cancelId.set(null);
    this.actionError.set(null);
  }

  private loadRecords(): void {
    this.fleet.maintenance(this.vehicleFilter.value).subscribe({
      next: (records) => this.records.set(records),
      error: () => this.failed.set(true),
    });
  }
}
