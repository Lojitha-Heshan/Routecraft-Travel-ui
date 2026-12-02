import { DatePipe, formatDate } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../../core/admin.service';
import { mondayOfIso, parseIso, shiftIso, todayIso } from '../../../core/date-utils';
import { STATUS_INFO, VEHICLE_BADGE, VEHICLE_STATUS_LABEL } from '../../../core/labels';
import { VehicleStatus } from '../../../core/models/admin';
import { BookingStatus } from '../../../core/models/booking';
import { Schedule, ScheduleEntry, VehicleSchedule } from '../../../core/models/crm';
import { PlacedEntry, layoutEntries } from '../../../core/schedule-layout';

const DAYS = 14;

interface Placed extends PlacedEntry<ScheduleEntry> {
  css: string;
  text: string;
  link: string[];
}

interface Row {
  vehicle: VehicleSchedule;
  status: VehicleStatus;
  placed: Placed[];
  lanes: number;
}

interface Day {
  iso: string;
  weekday: string;
  dayNumber: string;
  month: string;
  today: boolean;
  weekend: boolean;
}

@Component({
  selector: 'app-admin-schedule',
  imports: [RouterLink, DatePipe],
  templateUrl: './admin-schedule.html',
  styleUrl: './admin-schedule.css',
})
export class AdminSchedule implements OnInit {
  private readonly admin = inject(AdminService);

  protected readonly days = DAYS;
  protected readonly vehicleStatus = VEHICLE_STATUS_LABEL;
  protected readonly vehicleBadge = VEHICLE_BADGE;

  protected readonly windowStart = signal(mondayOfIso(todayIso()));
  protected readonly schedule = signal<Schedule | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);

  protected readonly windowEnd = computed(() => shiftIso(this.windowStart(), DAYS - 1));

  protected readonly dayList = computed<Day[]>(() => {
    const today = todayIso();
    return Array.from({ length: DAYS }, (_, i) => {
      const iso = shiftIso(this.windowStart(), i);
      const d = parseIso(iso);
      return {
        iso,
        weekday: formatDate(d, 'EEE', 'en-US'),
        dayNumber: formatDate(d, 'd', 'en-US'),
        month: i === 0 || d.getDate() === 1 ? formatDate(d, 'MMM', 'en-US') : '',
        today: iso === today,
        weekend: d.getDay() === 0 || d.getDay() === 6,
      };
    });
  });

  protected readonly rows = computed<Row[]>(() => {
    const s = this.schedule();
    if (!s) {
      return [];
    }
    return s.vehicles.map((vehicle) => {
      const { placed, lanes } = layoutEntries(vehicle.entries, this.windowStart(), DAYS);
      return {
        vehicle,
        status: vehicle.vehicleStatus as VehicleStatus,
        lanes,
        placed: placed.map((p) => ({
          ...p,
          css: p.entry.type === 'MAINTENANCE' ? 'bar-MAINTENANCE' : `bar-${p.entry.status}`,
          text: this.describe(p.entry),
          link:
            p.entry.type === 'BOOKING'
              ? ['/admin/bookings', String(p.entry.refId)]
              : ['/admin/maintenance'],
        })),
      };
    });
  });

  protected readonly entries = computed(() =>
    this.rows().flatMap((r) => r.placed.map((p) => ({ van: r.vehicle.registrationNo, ...p }))),
  );

  ngOnInit(): void {
    this.load();
  }

  protected shift(days: number): void {
    this.windowStart.set(shiftIso(this.windowStart(), days));
    this.load();
  }

  protected thisWeek(): void {
    this.windowStart.set(mondayOfIso(todayIso()));
    this.load();
  }

  protected goTo(value: string): void {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      this.windowStart.set(value);
      this.load();
    }
  }

  protected statusText(entry: ScheduleEntry): string {
    return entry.type === 'MAINTENANCE'
      ? 'Maintenance'
      : (STATUS_INFO[entry.status as BookingStatus]?.label ?? entry.status);
  }

  protected load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.admin.schedule(this.windowStart(), this.windowEnd()).subscribe({
      next: (s) => {
        this.schedule.set(s);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  private describe(entry: ScheduleEntry): string {
    const from = formatDate(entry.start, 'd MMM, h:mm a', 'en-US');
    const to = formatDate(entry.end, 'd MMM, h:mm a', 'en-US');
    return `${entry.label}, ${from} to ${to} (${this.statusText(entry)})`;
  }
}
