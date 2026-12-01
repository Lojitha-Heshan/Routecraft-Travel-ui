import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Booking,
  BookingRequestPayload,
  Payment,
  PaymentClaimPayload,
  PaymentSummary,
  Quotation,
} from './models/booking';

@Injectable({ providedIn: 'root' })
export class BookingService {
  private readonly http = inject(HttpClient);

  create(payload: BookingRequestPayload): Observable<Booking> {
    return this.http.post<Booking>('/api/v1/bookings', payload);
  }

  list(): Observable<Booking[]> {
    return this.http.get<Booking[]>('/api/v1/bookings');
  }

  get(id: number): Observable<Booking> {
    return this.http.get<Booking>(`/api/v1/bookings/${id}`);
  }

  quotations(bookingId: number): Observable<Quotation[]> {
    return this.http.get<Quotation[]>(`/api/v1/bookings/${bookingId}/quotations`);
  }

  accept(quotationId: number): Observable<Quotation> {
    return this.http.post<Quotation>(`/api/v1/quotations/${quotationId}/accept`, null);
  }

  decline(quotationId: number, reason: string | null): Observable<Quotation> {
    return this.http.post<Quotation>(
      `/api/v1/quotations/${quotationId}/decline`,
      reason ? { reason } : {},
    );
  }

  payments(bookingId: number): Observable<PaymentSummary> {
    return this.http.get<PaymentSummary>(`/api/v1/bookings/${bookingId}/payments`);
  }

  claimPayment(bookingId: number, payload: PaymentClaimPayload): Observable<Payment> {
    return this.http.post<Payment>(`/api/v1/bookings/${bookingId}/payment-claims`, payload);
  }

  withdrawClaim(paymentId: number): Observable<Payment> {
    return this.http.post<Payment>(`/api/v1/payments/${paymentId}/withdraw`, null);
  }
}
