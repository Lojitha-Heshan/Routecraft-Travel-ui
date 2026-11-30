import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { BookingReport, FinanceReport } from './models/report';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly http = inject(HttpClient);

  bookings(from: string, to: string): Observable<BookingReport> {
    return this.http.get<BookingReport>('/api/v1/reports/bookings', {
      params: this.range(from, to),
    });
  }

  finance(from: string, to: string): Observable<FinanceReport> {
    return this.http.get<FinanceReport>('/api/v1/reports/finance', {
      params: this.range(from, to),
    });
  }

  /** CSV is fetched with the auth header (a plain link cannot send the token). */
  csv(kind: 'bookings' | 'trip-profit', from: string, to: string): Observable<Blob> {
    return this.http.get(`/api/v1/reports/export/${kind}.csv`, {
      params: this.range(from, to),
      responseType: 'blob',
    });
  }

  private range(from: string, to: string): HttpParams {
    return new HttpParams().set('from', from).set('to', to);
  }
}
