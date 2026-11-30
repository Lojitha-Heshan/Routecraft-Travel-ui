import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Driver, Vehicle, VehicleStatus } from './models/admin';
import {
  CompleteMaintenancePayload,
  DriverPayload,
  MaintenanceDue,
  MaintenancePayload,
  MaintenanceRecord,
  VehiclePayload,
} from './models/fleet';

@Injectable({ providedIn: 'root' })
export class FleetService {
  private readonly http = inject(HttpClient);

  // ---- vehicles ----
  vehicles(): Observable<Vehicle[]> {
    return this.http.get<Vehicle[]>('/api/v1/vehicles');
  }

  createVehicle(payload: VehiclePayload): Observable<Vehicle> {
    return this.http.post<Vehicle>('/api/v1/vehicles', payload);
  }

  updateVehicle(id: number, payload: VehiclePayload): Observable<Vehicle> {
    return this.http.put<Vehicle>(`/api/v1/vehicles/${id}`, payload);
  }

  setVehicleStatus(id: number, status: VehicleStatus): Observable<Vehicle> {
    return this.http.patch<Vehicle>(`/api/v1/vehicles/${id}/status`, { status });
  }

  // ---- drivers ----
  drivers(): Observable<Driver[]> {
    return this.http.get<Driver[]>('/api/v1/drivers');
  }

  createDriver(payload: DriverPayload): Observable<Driver> {
    return this.http.post<Driver>('/api/v1/drivers', payload);
  }

  updateDriver(id: number, payload: DriverPayload): Observable<Driver> {
    return this.http.put<Driver>(`/api/v1/drivers/${id}`, payload);
  }

  setDriverActive(id: number, active: boolean): Observable<Driver> {
    return this.http.patch<Driver>(`/api/v1/drivers/${id}/active`, { active });
  }

  // ---- maintenance ----
  maintenance(vehicleId: number | null): Observable<MaintenanceRecord[]> {
    let params = new HttpParams();
    if (vehicleId !== null) {
      params = params.set('vehicleId', String(vehicleId));
    }
    return this.http.get<MaintenanceRecord[]>('/api/v1/maintenance', { params });
  }

  maintenanceDue(withinDays: number): Observable<MaintenanceDue[]> {
    const params = new HttpParams().set('withinDays', String(withinDays));
    return this.http.get<MaintenanceDue[]>('/api/v1/maintenance/due', { params });
  }

  scheduleMaintenance(payload: MaintenancePayload): Observable<MaintenanceRecord> {
    return this.http.post<MaintenanceRecord>('/api/v1/maintenance', payload);
  }

  completeMaintenance(
    id: number,
    payload: CompleteMaintenancePayload,
  ): Observable<MaintenanceRecord> {
    return this.http.post<MaintenanceRecord>(`/api/v1/maintenance/${id}/complete`, payload);
  }

  cancelMaintenance(id: number): Observable<MaintenanceRecord> {
    return this.http.post<MaintenanceRecord>(`/api/v1/maintenance/${id}/cancel`, null);
  }
}
