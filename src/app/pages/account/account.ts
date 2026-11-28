import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-account',
  template: `
    <h1 class="h3">My account</h1>
    <p>
      Signed in as <strong>{{ auth.email() }}</strong>
    </p>
    @if (failed()) {
      <div class="alert alert-danger">We could not load your bookings.</div>
    } @else if (count() !== null) {
      <p>
        You have <strong>{{ count() }}</strong> booking request(s).
      </p>
    }
    <p class="text-secondary">Booking screens are added in step 8.6.</p>
  `,
})
export class Account implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly http = inject(HttpClient);

  protected readonly count = signal<number | null>(null);
  protected readonly failed = signal(false);

  ngOnInit(): void {
    this.http.get<unknown[]>('/api/v1/bookings').subscribe({
      next: (list) => this.count.set(list.length),
      error: () => this.failed.set(true),
    });
  }
}
