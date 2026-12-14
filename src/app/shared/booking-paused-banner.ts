import { Component } from '@angular/core';
import { environment } from '../../environments/environment';

/**
 * Reusable operational banner displayed when online bookings are temporarily paused.
 * Controlled via `environment.bookingsPaused` feature toggle.
 */
@Component({
  selector: 'app-booking-paused-banner',
  standalone: true,
  template: `
    <!-- Render banner only when bookingsPaused flag is enabled -->
    @if (isPaused) {
      <div class="booking-banner" role="status" aria-live="polite">
        <span class="badge">PREVIEW MODE</span>
        <p>
          <strong>Online booking submissions are temporarily paused</strong> while we complete
          scheduled platform updates. You can still browse tour packages, fleet details, and portal
          features.
        </p>
      </div>
    }
  `,
  styles: [
    `
      .booking-banner {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 18px;
        margin: 12px 0;
        border-radius: 10px;
        background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%);
        border: 1px solid #f59e0b;
        color: #78350f;
        font-size: 0.92rem;
        line-height: 1.45;
        box-shadow: 0 2px 8px rgba(245, 158, 11, 0.12);
      }
      .badge {
        background: #d97706;
        color: #ffffff;
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.05em;
        padding: 4px 8px;
        border-radius: 6px;
        white-space: nowrap;
      }
      p {
        margin: 0;
      }
      @media (max-width: 600px) {
        .booking-banner {
          flex-direction: column;
          align-items: flex-start;
        }
      }
    `,
  ],
})
export class BookingPausedBanner {
  // Read the feature flag from environment config
  readonly isPaused = environment.bookingsPaused;
}
