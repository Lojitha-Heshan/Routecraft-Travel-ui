import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { TourPackage } from './models/tour-package';

@Injectable({ providedIn: 'root' })
export class TourPackageService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/packages';

  getAll(): Observable<TourPackage[]> {
    return this.http.get<TourPackage[]>(this.baseUrl);
  }

  getById(id: number): Observable<TourPackage> {
    return this.http.get<TourPackage>(`${this.baseUrl}/${id}`);
  }
}
