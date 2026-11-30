import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { forkJoin } from 'rxjs';
import { addDaysIso, lastMonthRange, monthStartIso, todayIso } from '../../../core/date-utils';
import { EXPENSE_LABEL, PAYMENT_METHOD_LABEL, STATUS_INFO } from '../../../core/labels';
import { BookingStatus } from '../../../core/models/booking';
import { ExpenseCategory } from '../../../core/models/admin';
import { BookingReport, FinanceReport } from '../../../core/models/report';
import { ReportService } from '../../../core/report.service';

const ORDER: BookingStatus[] = [
  'REQUESTED',
  'UNDER_REVIEW',
  'QUOTATION_SENT',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'DECLINED',
  'CANCELLED',
];

function rangeValid(group: {
  get(name: string): { value: string } | null;
}): ValidationErrors | null {
  const from = group.get('from')?.value;
  const to = group.get('to')?.value;
  if (!from || !to) {
    return null;
  }
  if (to < from) {
    return { order: true };
  }
  const days = (Date.parse(to) - Date.parse(from)) / 86_400_000;
  return days > 366 ? { tooLong: true } : null;
}

@Component({
  selector: 'app-admin-reports',
  imports: [ReactiveFormsModule, DatePipe, DecimalPipe],
  templateUrl: './admin-reports.html',
  styleUrl: './admin-reports.css',
})
export class AdminReports implements OnInit {
  private readonly reports = inject(ReportService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly maxDate = todayIso();

  protected readonly form = this.fb.group(
    {
      from: [monthStartIso(), [Validators.required]],
      to: [todayIso(), [Validators.required]],
    },
    { validators: (g) => rangeValid(g) },
  );

  protected readonly booking = signal<BookingReport | null>(null);
  protected readonly finance = signal<FinanceReport | null>(null);
  protected readonly loading = signal(false);
  protected readonly failed = signal(false);
  protected readonly downloading = signal<string | null>(null);
  protected readonly downloadError = signal<string | null>(null);

  protected readonly bookingRows = computed(() => {
    const r = this.booking();
    if (!r) return [];
    const max = Math.max(1, ...ORDER.map((s) => r.byStatus[s] ?? 0));
    return ORDER.map((s) => {
      const count = r.byStatus[s] ?? 0;
      return { label: STATUS_INFO[s].label, count, pct: (count / max) * 100 };
    });
  });

  protected readonly methodRows = computed(() =>
    Object.entries(this.finance()?.collectedByMethod ?? {}).map(([key, amount]) => ({
      label: PAYMENT_METHOD_LABEL[key as keyof typeof PAYMENT_METHOD_LABEL] ?? key,
      amount,
    })),
  );

  protected readonly categoryRows = computed(() =>
    Object.entries(this.finance()?.expensesByCategory ?? {}).map(([key, amount]) => ({
      label: EXPENSE_LABEL[key as ExpenseCategory] ?? key,
      amount,
    })),
  );

  ngOnInit(): void {
    this.run();
  }

  protected preset(kind: 'month' | 'last-month' | '30'): void {
    if (kind === 'month') {
      this.form.patchValue({ from: monthStartIso(), to: todayIso() });
    } else if (kind === 'last-month') {
      this.form.patchValue(lastMonthRange());
    } else {
      this.form.patchValue({ from: addDaysIso(-29), to: todayIso() });
    }
    this.run();
  }

  protected run(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { from, to } = this.form.getRawValue();
    this.loading.set(true);
    this.failed.set(false);
    forkJoin({
      booking: this.reports.bookings(from, to),
      finance: this.reports.finance(from, to),
    }).subscribe({
      next: ({ booking, finance }) => {
        this.booking.set(booking);
        this.finance.set(finance);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  protected download(kind: 'bookings' | 'trip-profit'): void {
    if (this.form.invalid || this.downloading()) {
      return;
    }
    const { from, to } = this.form.getRawValue();
    this.downloading.set(kind);
    this.downloadError.set(null);
    this.reports.csv(kind, from, to).subscribe({
      next: (blob) => {
        this.save(blob, `${kind}_${from}_${to}.csv`);
        this.downloading.set(null);
      },
      error: () => {
        this.downloading.set(null);
        this.downloadError.set('We could not prepare the file. Please try again.');
      },
    });
  }

  private save(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }
}
