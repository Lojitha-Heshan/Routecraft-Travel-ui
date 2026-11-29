import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TourPackage } from '../../core/models/tour-package';
import { TourPackageService } from '../../core/tour-package.service';
import { SITE } from '../../core/site-info';

@Component({
  selector: 'app-packages',
  imports: [RouterLink, DecimalPipe],
  templateUrl: './packages.html',
  styleUrl: './packages.css',
})
export class Packages implements OnInit {
  private readonly service = inject(TourPackageService);

  protected readonly packages = signal<TourPackage[]>([]);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly site = SITE;

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.service.getAll().subscribe({
      next: (data) => {
        this.packages.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }
}
