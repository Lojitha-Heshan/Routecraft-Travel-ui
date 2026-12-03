import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AdminService } from '../../../core/admin.service';
import { errorMessages } from '../../../core/http-errors';
import { SERVICE_LABEL } from '../../../core/labels';
import { CustomerDetail } from '../../../core/models/crm';
import { StatusBadge } from '../../../shared/status-badge';

@Component({
  selector: 'app-admin-customer-detail',
  imports: [RouterLink, DatePipe, StatusBadge],
  templateUrl: './admin-customer-detail.html',
  styleUrl: './admin-customer-detail.css',
})
export class AdminCustomerDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly admin = inject(AdminService);

  protected readonly serviceLabel = SERVICE_LABEL;
  protected readonly customer = signal<CustomerDetail | null>(null);
  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly failed = signal(false);

  protected readonly confirming = signal(false);
  protected readonly busy = signal(false);
  protected readonly actionError = signal<string | null>(null);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id < 1) {
      this.notFound.set(true);
      this.loading.set(false);
      return;
    }
    this.admin.customer(id).subscribe({
      next: (c) => {
        this.customer.set(c);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        if (err.status === 404) {
          this.notFound.set(true);
        } else {
          this.failed.set(true);
        }
        this.loading.set(false);
      },
    });
  }

  protected ask(): void {
    this.actionError.set(null);
    this.confirming.set(true);
  }

  protected cancel(): void {
    this.confirming.set(false);
    this.actionError.set(null);
  }

  protected confirm(): void {
    const c = this.customer();
    if (!c || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.admin.setCustomerActive(c.id, !c.active).subscribe({
      next: (updated) => {
        this.busy.set(false);
        this.confirming.set(false);
        this.customer.set(updated);
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.actionError.set(errorMessages(err)[0]);
      },
    });
  }
}
