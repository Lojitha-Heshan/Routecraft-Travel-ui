import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../../core/admin.service';
import { TRIP_BADGE, TRIP_STATUS_LABEL } from '../../../core/labels';
import { Trip, TripStatus } from '../../../core/models/admin';

interface Filter {
  key: string;
  label: string;
  statuses: TripStatus[] | null;
}

const FILTERS: Filter[] = [
  { key: 'active', label: 'Active', statuses: ['PLANNED', 'READY', 'IN_PROGRESS'] },
  { key: 'completed', label: 'Completed', statuses: ['COMPLETED'] },
  { key: 'cancelled', label: 'Cancelled', statuses: ['CANCELLED'] },
  { key: 'all', label: 'All', statuses: null },
];

@Component({
  selector: 'app-admin-trips',
  imports: [RouterLink, DatePipe],
  templateUrl: './admin-trips.html',
  styleUrl: './admin-trips.css',
})
export class AdminTrips implements OnInit {
  private readonly admin = inject(AdminService);

  protected readonly filters = FILTERS;
  protected readonly tripStatus = TRIP_STATUS_LABEL;
  protected readonly tripBadge = TRIP_BADGE;

  protected readonly trips = signal<Trip[]>([]);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly active = signal('active');

  protected readonly counts = computed(() => {
    const list = this.trips();
    const result: Record<string, number> = {};
    for (const f of FILTERS) {
      result[f.key] = f.statuses
        ? list.filter((t) => f.statuses!.includes(t.status)).length
        : list.length;
    }
    return result;
  });

  protected readonly visible = computed(() => {
    const filter = FILTERS.find((f) => f.key === this.active()) ?? FILTERS[0];
    const list = this.trips().filter((t) => !filter.statuses || filter.statuses.includes(t.status));
    // soonest first for active trips
    return filter.key === 'active'
      ? [...list].sort((a, b) => (a.scheduledStart ?? '').localeCompare(b.scheduledStart ?? ''))
      : list;
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.admin.trips().subscribe({
      next: (list) => {
        this.trips.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }
}
