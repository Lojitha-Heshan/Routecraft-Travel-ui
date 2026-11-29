import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { AdminService } from '../../../core/admin.service';
import { todayIso } from '../../../core/date-utils';
import { EXPENSE_CATEGORIES, EXPENSE_LABEL } from '../../../core/labels';
import { Expense, ExpenseCategory, ExpensePayload, TripProfit } from '../../../core/models/admin';

type Panel = { mode: 'add' } | { mode: 'edit'; id: number } | null;

const notFuture: ValidatorFn = (control) => {
  const value = control.value as string;
  return !value || value <= todayIso() ? null : { future: true };
};

@Component({
  selector: 'app-trip-expenses',
  imports: [ReactiveFormsModule, DatePipe, DecimalPipe],
  templateUrl: './trip-expenses.html',
  styleUrl: './trip-expenses.css',
})
export class TripExpenses implements OnInit {
  readonly tripId = input.required<number>();
  readonly tripStatus = input.required<string>();

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly admin = inject(AdminService);

  protected readonly categories = EXPENSE_CATEGORIES;
  protected readonly categoryLabel = EXPENSE_LABEL;
  protected readonly maxDate = todayIso();

  protected readonly expenses = signal<Expense[]>([]);
  protected readonly profit = signal<TripProfit | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly panel = signal<Panel>(null);
  protected readonly busy = signal(false);
  protected readonly errors = signal<string[]>([]);
  protected readonly notice = signal<string | null>(null);

  protected readonly canAdd = computed(() =>
    ['IN_PROGRESS', 'COMPLETED'].includes(this.tripStatus()),
  );

  protected readonly categoryRows = computed(() => {
    const p = this.profit();
    if (!p) return [];
    return Object.entries(p.expensesByCategory).map(([key, amount]) => ({
      label: EXPENSE_LABEL[key as ExpenseCategory] ?? key,
      amount,
    }));
  });

  protected readonly form = this.fb.group({
    category: ['FUEL' as ExpenseCategory, [Validators.required]],
    amount: [null as number | null, [Validators.required, Validators.min(0.01)]],
    expenseDate: [todayIso(), [Validators.required, notFuture]],
    description: ['', [Validators.required, Validators.maxLength(200)]],
    receiptRef: ['', [Validators.maxLength(200)]],
    reason: ['', [Validators.maxLength(500)]],
  });

  ngOnInit(): void {
    this.load();
  }

  protected openAdd(): void {
    this.errors.set([]);
    this.notice.set(null);
    this.form.reset({
      category: 'FUEL',
      amount: null,
      expenseDate: todayIso(),
      description: '',
      receiptRef: '',
      reason: '',
    });
    this.form.controls.reason.setValidators([Validators.maxLength(500)]);
    this.form.controls.reason.updateValueAndValidity();
    this.panel.set({ mode: 'add' });
  }

  protected openEdit(e: Expense): void {
    this.errors.set([]);
    this.notice.set(null);
    this.form.reset({
      category: e.category,
      amount: e.amount,
      expenseDate: e.expenseDate,
      description: e.description,
      receiptRef: e.receiptRef ?? '',
      reason: '',
    });
    this.form.controls.reason.setValidators([Validators.required, Validators.maxLength(500)]);
    this.form.controls.reason.updateValueAndValidity();
    this.panel.set({ mode: 'edit', id: e.id });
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
    const payload: ExpensePayload = {
      category: v.category,
      amount: Math.round((v.amount ?? 0) * 100) / 100,
      expenseDate: v.expenseDate,
      description: v.description.trim(),
      receiptRef: v.receiptRef.trim() || null,
    };

    this.busy.set(true);
    const call =
      p.mode === 'add'
        ? this.admin.addExpense(this.tripId(), payload)
        : this.admin.correctExpense(p.id, { ...payload, reason: v.reason.trim() });

    call.subscribe({
      next: () => {
        this.busy.set(false);
        this.panel.set(null);
        this.notice.set(
          p.mode === 'add'
            ? 'Expense recorded.'
            : 'Expense corrected. The old values are kept in the audit trail.',
        );
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        const body = err.error as { message?: string; fieldErrors?: Record<string, string> } | null;
        if (err.status === 400 && body?.fieldErrors) {
          this.errors.set(Object.values(body.fieldErrors));
        } else if (body?.message && [400, 404, 409].includes(err.status)) {
          this.errors.set([body.message]);
        } else {
          this.errors.set(['Something went wrong. Please try again.']);
        }
      },
    });
  }

  protected load(): void {
    this.loading.set(true);
    this.failed.set(false);
    forkJoin({
      expenses: this.admin.expenses(this.tripId()),
      profit: this.admin.profit(this.tripId()).pipe(catchError(() => of(null))),
    }).subscribe({
      next: ({ expenses, profit }) => {
        this.expenses.set(expenses);
        this.profit.set(profit);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }
}
