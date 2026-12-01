import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../../core/admin.service';
import { PAYMENT_METHOD_LABEL } from '../../../core/labels';
import { PendingPayment } from '../../../core/models/admin';

@Component({
  selector: 'app-pending-payments',
  imports: [RouterLink, DatePipe, DecimalPipe],
  templateUrl: './pending-payments.html',
  styleUrl: './pending-payments.css',
})
export class PendingPayments implements OnInit {
  private readonly admin = inject(AdminService);

  protected readonly methodLabel = PAYMENT_METHOD_LABEL;
  protected readonly items = signal<PendingPayment[]>([]);

  ngOnInit(): void {
    this.admin.pendingPayments().subscribe({
      next: (list) => this.items.set(list),
      error: () => this.items.set([]),
    });
  }
}
