import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AdminPaymentSummary,
  Dashboard,
  Driver,
  Expense,
  ExpenseCorrectionPayload,
  ExpensePayload,
  PaymentPayload,
  QuotationPayload,
  StatusHistoryEntry,
  Trip,
  TripProfit,
  TripStatus,
  Vehicle,
  Outstanding,
  PendingPayment,
} from './models/admin';
import { Booking, BookingStatus, Quotation } from './models/booking';
import { CustomerDetail, CustomerSearch, Schedule } from './models/crm';
import { PackagePayload, TourPackage } from './models/tour-package';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);

  // ---- dashboard and bookings ----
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

  // ---- trips ----
  trips(): Observable<Trip[]> {
    return this.http.get<Trip[]>('/api/v1/trips');
  }

  trip(id: number): Observable<Trip> {
    return this.http.get<Trip>(`/api/v1/trips/${id}`);
  }

  createTrip(bookingId: number): Observable<Trip> {
    return this.http.post<Trip>(`/api/v1/bookings/${bookingId}/trip`, null);
  }

  drivers(): Observable<Driver[]> {
    return this.http.get<Driver[]>('/api/v1/drivers');
  }

  assignDriver(tripId: number, driverId: number): Observable<Trip> {
    return this.http.put<Trip>(`/api/v1/trips/${tripId}/driver`, { driverId });
  }

  changeTripStatus(tripId: number, status: TripStatus, notes: string | null): Observable<Trip> {
    return this.http.patch<Trip>(`/api/v1/trips/${tripId}/status`, { status, notes });
  }

  // ---- expenses ----
  expenses(tripId: number): Observable<Expense[]> {
    return this.http.get<Expense[]>(`/api/v1/trips/${tripId}/expenses`);
  }

  addExpense(tripId: number, payload: ExpensePayload): Observable<Expense> {
    return this.http.post<Expense>(`/api/v1/trips/${tripId}/expenses`, payload);
  }

  correctExpense(expenseId: number, payload: ExpenseCorrectionPayload): Observable<Expense> {
    return this.http.put<Expense>(`/api/v1/expenses/${expenseId}`, payload);
  }

  profit(tripId: number): Observable<TripProfit> {
    return this.http.get<TripProfit>(`/api/v1/trips/${tripId}/profit`);
  }

  // ---- payments ----
  paymentSummary(bookingId: number): Observable<AdminPaymentSummary> {
    return this.http.get<AdminPaymentSummary>(`/api/v1/bookings/${bookingId}/payments`);
  }

  outstanding(): Observable<Outstanding> {
    return this.http.get<Outstanding>('/api/v1/payments/outstanding');
  }

  recordPayment(bookingId: number, payload: PaymentPayload) {
    return this.http.post(`/api/v1/bookings/${bookingId}/payments`, payload);
  }

  voidPayment(paymentId: number, reason: string) {
    return this.http.patch(`/api/v1/payments/${paymentId}/void`, { reason });
  }

  // ---- payment claims ----
  pendingPayments(): Observable<PendingPayment[]> {
    return this.http.get<PendingPayment[]>('/api/v1/payments/pending');
  }

  confirmPayment(paymentId: number) {
    return this.http.post(`/api/v1/payments/${paymentId}/confirm`, null);
  }

  rejectPayment(paymentId: number, reason: string) {
    return this.http.post(`/api/v1/payments/${paymentId}/reject`, { reason });
  }

  // ---- tour packages ----
  adminPackages(): Observable<TourPackage[]> {
    return this.http.get<TourPackage[]>('/api/v1/admin/packages');
  }

  createPackage(payload: PackagePayload): Observable<TourPackage> {
    return this.http.post<TourPackage>('/api/v1/admin/packages', payload);
  }

  updatePackage(id: number, payload: PackagePayload): Observable<TourPackage> {
    return this.http.put<TourPackage>(`/api/v1/admin/packages/${id}`, payload);
  }

  setPackagePublished(id: number, published: boolean): Observable<TourPackage> {
    return this.http.post<TourPackage>(
      `/api/v1/admin/packages/${id}/${published ? 'publish' : 'unpublish'}`,
      null,
    );
  }

  // ---- customers and schedule ----
  customers(term: string): Observable<CustomerSearch> {
    let params = new HttpParams();
    if (term) {
      params = params.set('q', term);
    }
    return this.http.get<CustomerSearch>('/api/v1/admin/customers', { params });
  }

  customer(id: number): Observable<CustomerDetail> {
    return this.http.get<CustomerDetail>(`/api/v1/admin/customers/${id}`);
  }

  schedule(from: string, to: string): Observable<Schedule> {
    const params = new HttpParams().set('from', from).set('to', to);
    return this.http.get<Schedule>('/api/v1/admin/schedule', { params });
  }
  setCustomerActive(id: number, active: boolean): Observable<CustomerDetail> {
    return this.http.patch<CustomerDetail>(`/api/v1/admin/customers/${id}/active`, { active });
  }
}
