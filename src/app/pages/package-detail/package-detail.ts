import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TourPackage } from '../../core/models/tour-package';
import { TourPackageService } from '../../core/tour-package.service';

@Component({
  selector: 'app-package-detail',
  imports: [RouterLink, DecimalPipe],
  templateUrl: './package-detail.html',
  styleUrl: './package-detail.css',
})
export class PackageDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(TourPackageService);

  protected readonly pkg = signal<TourPackage | null>(null);
  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly failed = signal(false);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id < 1) {
      this.notFound.set(true);
      this.loading.set(false);
      return;
    }

    this.service.getById(id).subscribe({
      next: (data) => {
        this.pkg.set(data);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        if (err.status === 404) {
          this.notFound.set(true);
        } else {
          this.failed.set(true);
        }
        this.loading.set(false);
      },
    });
  }
}
