import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { addDaysIso, todayIso } from '../../../core/date-utils';
import { FleetService } from '../../../core/fleet.service';
import { errorMessages } from '../../../core/http-errors';
import { Driver } from '../../../core/models/admin';
import { DriverPayload } from '../../../core/models/fleet';

type Panel = { mode: 'add' } | { mode: 'edit'; id: number } | null;

@Component({
  selector: 'app-admin-drivers',
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './admin-drivers.html',
  styleUrl: './admin-drivers.css',
})
export class AdminDrivers implements OnInit {
  private readonly fleet = inject(FleetService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly drivers = signal<Driver[]>([]);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly panel = signal<Panel>(null);
  protected readonly busy = signal(false);
  protected readonly errors = signal<string[]>([]);
  protected readonly notice = signal<string | null>(null);
  protected readonly deactivateId = signal<number | null>(null);
  protected readonly rowError = signal<string | null>(null);

  protected readonly form = this.fb.group({
    fullName: ['', [Validators.required, Validators.maxLength(100)]],
    phone: [
      '',
      [Validators.required, Validators.maxLength(20), Validators.pattern(/^[0-9+\-\s()]{7,20}$/)],
    ],
    licenceNo: ['', [Validators.required, Validators.maxLength(30)]],
    licenceExpiry: ['', [Validators.required]],
    notes: ['', [Validators.maxLength(5000)]],
  });

  ngOnInit(): void {
    this.load();
  }

  protected invalid(name: string): boolean {
    const c = this.form.get(name);
    return !!c && c.touched && c.invalid;
  }

  protected licence(d: Driver): { label: string; badge: string } | null {
    if (d.licenceExpiry < todayIso()) {
      return { label: 'Expired', badge: 'bg-danger-subtle text-danger-emphasis' };
    }
    if (d.licenceExpiry <= addDaysIso(30)) {
      return { label: 'Expires soon', badge: 'bg-warning-subtle text-warning-emphasis' };
    }
    return null;
  }

  protected load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.fleet.drivers().subscribe({
      next: (list) => {
        this.drivers.set(list);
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
    this.form.reset({ fullName: '', phone: '', licenceNo: '', licenceExpiry: '', notes: '' });
    this.panel.set({ mode: 'add' });
  }

  protected openEdit(d: Driver): void {
    this.reset();
    this.form.reset({
      fullName: d.fullName,
      phone: d.phone,
      licenceNo: d.licenceNo,
      licenceExpiry: d.licenceExpiry,
      notes: d.notes ?? '',
    });
    this.panel.set({ mode: 'edit', id: d.id });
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
    const payload: DriverPayload = {
      fullName: v.fullName.trim(),
      phone: v.phone.trim(),
      licenceNo: v.licenceNo.trim().toUpperCase(),
      licenceExpiry: v.licenceExpiry,
      notes: v.notes.trim() || null,
    };

    this.busy.set(true);
    const call =
      p.mode === 'add' ? this.fleet.createDriver(payload) : this.fleet.updateDriver(p.id, payload);
    call.subscribe({
      next: () => {
        this.busy.set(false);
        this.panel.set(null);
        this.notice.set(p.mode === 'add' ? 'Driver added.' : 'Driver updated.');
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.errors.set(errorMessages(err));
      },
    });
  }

  protected askDeactivate(id: number): void {
    this.rowError.set(null);
    this.deactivateId.set(id);
  }

  protected cancelDeactivate(): void {
    this.deactivateId.set(null);
    this.rowError.set(null);
  }

  protected setActive(d: Driver, active: boolean): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.rowError.set(null);
    this.fleet.setDriverActive(d.id, active).subscribe({
      next: () => {
        this.busy.set(false);
        this.deactivateId.set(null);
        this.notice.set(
          active ? `${d.fullName} is active again.` : `${d.fullName} was deactivated.`,
        );
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.rowError.set(errorMessages(err)[0]);
      },
    });
  }

  private reset(): void {
    this.errors.set([]);
    this.notice.set(null);
    this.panel.set(null);
    this.deactivateId.set(null);
  }
}
