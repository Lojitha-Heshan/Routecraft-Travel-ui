import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import {
  FormControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../../core/admin.service';
import { errorMessages } from '../../../core/http-errors';
import { PackagePayload, TourPackage } from '../../../core/models/tour-package';

type SectionKey = 'destinations' | 'inclusions' | 'exclusions';
type Panel = { mode: 'add' } | { mode: 'edit'; id: number } | null;

interface Section {
  key: SectionKey;
  label: string;
  hint: string;
  placeholder: string;
  min: number;
  max: number;
}

const SECTIONS: Section[] = [
  {
    key: 'destinations',
    label: 'Route',
    hint: 'The stops, in order. At least one.',
    placeholder: 'e.g. Kandy',
    min: 1,
    max: 15,
  },
  {
    key: 'inclusions',
    label: 'Included',
    hint: 'What the price covers.',
    placeholder: 'e.g. Fuel',
    min: 0,
    max: 20,
  },
  {
    key: 'exclusions',
    label: 'Not included',
    hint: 'What the customer pays separately.',
    placeholder: 'e.g. Meals',
    min: 0,
    max: 20,
  },
];

@Component({
  selector: 'app-admin-packages',
  imports: [ReactiveFormsModule, DecimalPipe, RouterLink],
  templateUrl: './admin-packages.html',
  styleUrl: './admin-packages.css',
})
export class AdminPackages implements OnInit {
  private readonly admin = inject(AdminService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly sections = SECTIONS;

  protected readonly packages = signal<TourPackage[]>([]);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly panel = signal<Panel>(null);
  protected readonly busy = signal(false);
  protected readonly errors = signal<string[]>([]);
  protected readonly notice = signal<string | null>(null);
  protected readonly stopsError = signal(false);

  protected readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(150)]],
    description: ['', [Validators.required, Validators.maxLength(5000)]],
    durationDays: [1, [Validators.required, Validators.min(1), Validators.max(30)]],
    indicativePrice: [null as number | null, [Validators.required, Validators.min(0.01)]],
    destinations: this.fb.array([this.item(150)]),
    inclusions: this.fb.array<FormControl<string>>([]),
    exclusions: this.fb.array<FormControl<string>>([]),
  });

  ngOnInit(): void {
    this.load();
  }

  protected list(key: SectionKey) {
    return this.form.controls[key];
  }

  protected invalid(name: string): boolean {
    const c = this.form.get(name);
    return !!c && c.touched && c.invalid;
  }

  protected load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.admin.adminPackages().subscribe({
      next: (list) => {
        this.packages.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  protected addItem(s: Section): void {
    if (this.list(s.key).length < s.max) {
      this.list(s.key).push(this.item(s.key === 'destinations' ? 150 : 200));
    }
  }

  protected removeItem(s: Section, index: number): void {
    if (this.list(s.key).length > s.min) {
      this.list(s.key).removeAt(index);
    }
  }

  protected openAdd(): void {
    this.reset();
    this.form.reset({ title: '', description: '', durationDays: 1, indicativePrice: null });
    this.fill('destinations', ['']);
    this.fill('inclusions', []);
    this.fill('exclusions', []);
    this.panel.set({ mode: 'add' });
  }

  protected openEdit(p: TourPackage): void {
    this.reset();
    this.form.reset({
      title: p.title,
      description: p.description,
      durationDays: p.durationDays,
      indicativePrice: p.indicativePrice,
    });
    this.fill('destinations', p.destinations);
    this.fill('inclusions', p.inclusions);
    this.fill('exclusions', p.exclusions);
    this.panel.set({ mode: 'edit', id: p.id });
  }

  protected close(): void {
    this.panel.set(null);
    this.errors.set([]);
  }

  protected save(): void {
    const p = this.panel();
    if (!p || this.busy()) {
      return;
    }
    this.errors.set([]);

    const destinations = this.clean('destinations');
    this.stopsError.set(destinations.length === 0);
    if (this.form.invalid || destinations.length === 0) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    const payload: PackagePayload = {
      title: v.title.trim(),
      description: v.description.trim(),
      durationDays: v.durationDays,
      indicativePrice: Math.round((v.indicativePrice ?? 0) * 100) / 100,
      destinations,
      inclusions: this.clean('inclusions'),
      exclusions: this.clean('exclusions'),
    };

    this.busy.set(true);
    const call =
      p.mode === 'add'
        ? this.admin.createPackage(payload)
        : this.admin.updatePackage(p.id, payload);
    call.subscribe({
      next: () => {
        this.busy.set(false);
        this.panel.set(null);
        this.notice.set(
          p.mode === 'add'
            ? 'Package saved as a draft. Publish it when you want customers to see it.'
            : 'Package updated.',
        );
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.errors.set(errorMessages(err));
      },
    });
  }

  protected setPublished(p: TourPackage, published: boolean): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.notice.set(null);
    this.admin.setPackagePublished(p.id, published).subscribe({
      next: () => {
        this.busy.set(false);
        this.notice.set(
          published
            ? `"${p.title}" is now visible on the website.`
            : `"${p.title}" is hidden from the website.`,
        );
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.errors.set(errorMessages(err));
      },
    });
  }

  private clean(key: SectionKey): string[] {
    return this.list(key)
      .controls.map((c) => c.value.trim())
      .filter((v) => v.length > 0);
  }

  private fill(key: SectionKey, values: string[]): void {
    const array = this.list(key);
    array.clear();
    values.forEach((v) => array.push(this.item(key === 'destinations' ? 150 : 200, v)));
  }

  private item(max: number, value = '') {
    return this.fb.control(value, [Validators.maxLength(max)]);
  }

  private reset(): void {
    this.errors.set([]);
    this.notice.set(null);
    this.stopsError.set(false);
    this.panel.set(null);
  }
}
