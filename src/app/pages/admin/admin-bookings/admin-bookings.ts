import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BookingService } from '../../../core/booking.service';
import { SERVICE_LABEL } from '../../../core/labels';
import { Booking, BookingStatus } from '../../../core/models/booking';
import { StatusBadge } from '../../../shared/status-badge';

interface Filter {
  key: string;
  label: string;
  statuses: BookingStatus[] | null;
}

const FILTERS: Filter[] = [
  { key: 'all', label: 'All', statuses: null },
  { key: 'needs-review', label: 'Needs review', statuses: ['REQUESTED', 'UNDER_REVIEW'] },
  { key: 'quotation-sent', label: 'Quotation sent', statuses: ['QUOTATION_SENT'] },
  { key: 'confirmed', label: 'Confirmed', statuses: ['CONFIRMED'] },
  { key: 'in-progress', label: 'In progress', statuses: ['IN_PROGRESS'] },
  { key: 'completed', label: 'Completed', statuses: ['COMPLETED'] },
  { key: 'closed', label: 'Declined or cancelled', statuses: ['DECLINED', 'CANCELLED'] },
];

@Component({
  selector: 'app-admin-bookings',
  imports: [RouterLink, DatePipe, StatusBadge],
  templateUrl: './admin-bookings.html',
  styleUrl: './admin-bookings.css',
})
export class AdminBookings implements OnInit {
  private readonly api = inject(BookingService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly filters = FILTERS;
  protected readonly serviceLabel = SERVICE_LABEL;

  protected readonly bookings = signal<Booking[]>([]);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly active = signal(this.initialFilter());
  protected readonly search = signal('');

  protected readonly counts = computed(() => {
    const list = this.bookings();
    const result: Record<string, number> = {};
    for (const f of FILTERS) {
      result[f.key] = f.statuses
        ? list.filter((b) => f.statuses!.includes(b.status)).length
        : list.length;
    }
    return result;
  });

  protected readonly visible = computed(() => {
    const filter = FILTERS.find((f) => f.key === this.active()) ?? FILTERS[0];
    const term = this.search().trim().toLowerCase();
    return this.bookings().filter(
      (b) =>
        (!filter.statuses || filter.statuses.includes(b.status)) &&
        (!term ||
          b.reference.toLowerCase().includes(term) ||
          b.customerName.toLowerCase().includes(term)),
    );
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.api.list().subscribe({
      next: (list) => {
        this.bookings.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  protected select(key: string): void {
    this.active.set(key);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { filter: key === 'all' ? null : key },
      replaceUrl: true,
    });
  }

  private initialFilter(): string {
    const key = this.route.snapshot.queryParamMap.get('filter');
    return FILTERS.some((f) => f.key === key) ? (key as string) : 'all';
  }
}
