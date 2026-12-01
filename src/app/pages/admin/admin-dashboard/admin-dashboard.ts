import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../../core/admin.service';
import { TRIP_STATUS_LABEL } from '../../../core/labels';
import { Dashboard } from '../../../core/models/admin';
import { OutstandingBalances } from '../outstanding-balances/outstanding-balances';
// Aluth eka: PendingPayments import
import { PendingPayments } from '../pending-payments/pending-payments';

@Component({
  selector: 'app-admin-dashboard',
  // Aluth eka: PendingPayments added to imports array
  imports: [RouterLink, DatePipe, OutstandingBalances, PendingPayments],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.css',
})
export class AdminDashboard implements OnInit {
  private readonly admin = inject(AdminService);

  protected readonly tripStatus = TRIP_STATUS_LABEL;
  protected readonly data = signal<Dashboard | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.admin.dashboard().subscribe({
      next: (d) => {
        this.data.set(d);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }
}
