import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Dashboard, QuotationPayload, StatusHistoryEntry, Vehicle } from './models/admin';
import { Booking, BookingStatus, Quotation } from './models/booking';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);

  dashboard(): Observable<Dashboard> {
    return this.http.get<Dashboard>('/api/v1/dashboard');
  }

  history(bookingId: number): Observable<StatusHistoryEntry[]> {
    return this.http.get<StatusHistoryEntry[]>(`/api/v1/bookings/${bookingId}/history`);
  }

  changeStatus(
    bookingId: number,
    status: BookingStatus,
    reason: string | null,
  ): Observable<Booking> {
    return this.http.patch<Booking>(`/api/v1/bookings/${bookingId}/status`, { status, reason });
  }

  createQuotation(bookingId: number, payload: QuotationPayload): Observable<Quotation> {
    return this.http.post<Quotation>(`/api/v1/bookings/${bookingId}/quotations`, payload);
  }

  sendQuotation(quotationId: number): Observable<Quotation> {
    return this.http.post<Quotation>(`/api/v1/quotations/${quotationId}/send`, null);
  }

  availableVehicles(bookingId: number): Observable<Vehicle[]> {
    return this.http.get<Vehicle[]>(`/api/v1/bookings/${bookingId}/available-vehicles`);
  }

  confirm(bookingId: number, vehicleId: number): Observable<Booking> {
    return this.http.post<Booking>(`/api/v1/bookings/${bookingId}/confirm`, { vehicleId });
  }
}
