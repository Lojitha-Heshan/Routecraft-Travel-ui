import { Injectable, InjectionToken, signal } from '@angular/core';

/** How long a request may take before we tell the visitor that the server is waking up. */
export const SLOW_AFTER_MS = new InjectionToken<number>('SLOW_AFTER_MS', {
  providedIn: 'root',
  factory: () => 4000,
});

@Injectable({ providedIn: 'root' })
export class ConnectivityService {
  readonly serverUnreachable = signal(false);
  readonly slowResponse = signal(false);
  private slowCount = 0;

  markSlow(): void {
    this.slowCount++;
    this.slowResponse.set(true);
  }

  markFinished(): void {
    this.slowCount = Math.max(0, this.slowCount - 1);
    this.slowResponse.set(this.slowCount > 0);
  }
}
