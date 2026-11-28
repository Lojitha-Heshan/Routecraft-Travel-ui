import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';

@Component({
  selector: 'app-admin-dashboard',
  template: `
    <h1 class="h3">Admin</h1>
    @if (failed()) {
      <div class="alert alert-danger">We could not load the dashboard.</div>
    } @else if (pending() !== null) {
      <p>
        Pending booking requests: <strong>{{ pending() }}</strong>
      </p>
    }
    <p class="text-secondary">Admin screens are added in step 8.7.</p>
  `,
})
export class AdminDashboard implements OnInit {
  private readonly http = inject(HttpClient);

  protected readonly pending = signal<number | null>(null);
  protected readonly failed = signal(false);

  ngOnInit(): void {
    this.http.get<{ pendingRequests: number }>('/api/v1/dashboard').subscribe({
      next: (data) => this.pending.set(data.pendingRequests),
      error: () => this.failed.set(true),
    });
  }
}
