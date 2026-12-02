import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  Subject,
  catchError,
  debounceTime,
  distinctUntilChanged,
  map,
  merge,
  of,
  startWith,
  switchMap,
  tap,
} from 'rxjs';
import { AdminService } from '../../../core/admin.service';
import { CustomerSummary } from '../../../core/models/crm';

@Component({
  selector: 'app-admin-customers',
  imports: [RouterLink, DatePipe, ReactiveFormsModule],
  templateUrl: './admin-customers.html',
  styleUrl: './admin-customers.css',
})
export class AdminCustomers {
  private readonly admin = inject(AdminService);
  private readonly route = inject(ActivatedRoute);
  private readonly retrySignal = new Subject<void>();

  // a link from a booking can open this page already searching for that customer's phone
  protected readonly search = new FormControl(this.route.snapshot.queryParamMap.get('q') ?? '', {
    nonNullable: true,
  });

  protected readonly customers = signal<CustomerSummary[]>([]);
  protected readonly mayHaveMore = signal(false);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);

  constructor() {
    const typed$ = this.search.valueChanges.pipe(
      startWith(this.search.value),
      debounceTime(300),
      map((value) => value.trim()),
      distinctUntilChanged(),
    );
    const retried$ = this.retrySignal.pipe(map(() => this.search.value.trim()));

    merge(typed$, retried$)
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.failed.set(false);
        }),
        switchMap((term) =>
          this.admin.customers(term).pipe(
            catchError(() => {
              this.failed.set(true);
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((result) => {
        if (result) {
          this.customers.set(result.customers);
          this.mayHaveMore.set(result.mayHaveMore);
        }
        this.loading.set(false);
      });
  }

  protected retry(): void {
    this.retrySignal.next();
  }
}
