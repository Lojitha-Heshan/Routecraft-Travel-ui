import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../../core/admin.service';
import { Outstanding } from '../../../core/models/admin';

@Component({
  selector: 'app-outstanding-balances',
  imports: [RouterLink, DecimalPipe],
  templateUrl: './outstanding-balances.html',
  styleUrl: './outstanding-balances.css',
})
export class OutstandingBalances implements OnInit {
  private readonly admin = inject(AdminService);

  protected readonly data = signal<Outstanding | null>(null);
  protected readonly failed = signal(false);

  ngOnInit(): void {
    this.admin.outstanding().subscribe({
      next: (d) => this.data.set(d),
      error: () => this.failed.set(true),
    });
  }
}
