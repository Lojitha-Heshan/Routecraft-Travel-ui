import { Component, computed, input } from '@angular/core';
import { STATUS_INFO } from '../core/labels';
import { BookingStatus } from '../core/models/booking';

@Component({
  selector: 'app-status-badge',
  template: `<span class="badge fw-semibold" [class]="info().badge">{{ info().label }}</span>`,
})
export class StatusBadge {
  readonly status = input.required<BookingStatus>();
  protected readonly info = computed(() => STATUS_INFO[this.status()]);
}
