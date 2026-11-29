import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { map } from 'rxjs';
import { AdminService } from '../../../core/admin.service';
import { todayIso, tomorrowIso } from '../../../core/date-utils';
import { CHARGE_TYPES } from '../../../core/labels';
import { QuotationPayload } from '../../../core/models/admin';
import { ChargeType } from '../../../core/models/booking';

const MAX_ITEMS = 20;

const afterToday: ValidatorFn = (control) => {
  const value = control.value as string;
  return !value || value > todayIso() ? null : { notFuture: true };
};

@Component({
  selector: 'app-quotation-builder',
  imports: [ReactiveFormsModule, DecimalPipe],
  templateUrl: './quotation-builder.html',
  styleUrl: './quotation-builder.css',
})
export class QuotationBuilder {
  readonly bookingId = input.required<number>();
  readonly created = output<void>();
  readonly cancelled = output<void>();

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly admin = inject(AdminService);

  protected readonly chargeTypes = CHARGE_TYPES;
  protected readonly maxItems = MAX_ITEMS;
  protected readonly tomorrow = tomorrowIso();
  protected readonly submitting = signal(false);
  protected readonly errors = signal<string[]>([]);

  protected readonly form = this.fb.group({
    items: this.fb.array([this.item('BASE_HIRE')]),
    validUntil: ['', [Validators.required, afterToday]],
    paymentTerms: ['', [Validators.required, Validators.maxLength(1000)]],
    notes: ['', [Validators.maxLength(1000)]],
  });

  // re-computes the live total whenever any value in the form changes
  private readonly tick = toSignal(this.form.valueChanges.pipe(map(() => Date.now())), {
    initialValue: 0,
  });

  protected readonly totalCents = computed(() => {
    this.tick();
    return this.items.controls.reduce(
      (sum, group) => sum + Math.round((group.controls.amount.value ?? 0) * 100),
      0,
    );
  });

  protected get items() {
    return this.form.controls.items;
  }

  protected addItem(): void {
    if (this.items.length < MAX_ITEMS) {
      this.items.push(this.item('OTHER'));
    }
  }

  protected removeItem(index: number): void {
    if (this.items.length > 1) {
      this.items.removeAt(index);
    }
  }

  protected submit(): void {
    if (this.submitting()) {
      return;
    }
    this.errors.set([]);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    const payload: QuotationPayload = {
      items: v.items.map((i) => ({
        chargeType: i.chargeType,
        description: i.description.trim(),
        amount: Math.round((i.amount ?? 0) * 100) / 100,
      })),
      validUntil: v.validUntil,
      paymentTerms: v.paymentTerms.trim(),
      notes: v.notes.trim() || null,
    };

    this.submitting.set(true);
    this.admin.createQuotation(this.bookingId(), payload).subscribe({
      next: () => {
        this.submitting.set(false);
        this.created.emit();
      },
      error: (err: HttpErrorResponse) => {
        this.submitting.set(false);
        const body = err.error as { message?: string; fieldErrors?: Record<string, string> } | null;
        if (err.status === 400 && body?.fieldErrors) {
          this.errors.set(Object.values(body.fieldErrors));
        } else if (
          body?.message &&
          (err.status === 400 || err.status === 409 || err.status === 404)
        ) {
          this.errors.set([body.message]);
        } else {
          this.errors.set(['Something went wrong. Please try again.']);
        }
      },
    });
  }

  private item(type: ChargeType) {
    return this.fb.group({
      chargeType: [type, [Validators.required]],
      description: ['', [Validators.required, Validators.maxLength(200)]],
      amount: [null as number | null, [Validators.required, Validators.min(0.01)]],
    });
  }
}
