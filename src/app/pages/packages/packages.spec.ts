import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Packages } from './packages';

const samplePackage = {
  id: 1,
  title: 'Hill Country Escape',
  description: 'Three days in the hills.',
  durationDays: 3,
  destinations: ['Kandy', 'Ella'],
  inclusions: ['Fuel'],
  exclusions: [],
  indicativePrice: 64750,
  currency: 'LKR',
  priceNote: 'Indicative price only',
  published: true,
  updatedAt: '2026-12-01T00:00:00',
};

describe('Packages', () => {
  function setup() {
    TestBed.configureTestingModule({
      imports: [Packages],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(Packages);
    const controller = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    return { fixture, controller, el: fixture.nativeElement as HTMLElement };
  }

  it('lists the packages the API returns', () => {
    const { fixture, controller, el } = setup();

    controller.expectOne('/api/v1/packages').flush([samplePackage]);
    fixture.detectChanges();

    expect(el.textContent).toContain('Hill Country Escape');
    expect(el.textContent).toContain('Kandy');
    expect(el.textContent).toContain('LKR 64,750');
    controller.verify();
  });

  it('offers a retry when the API fails, then shows the empty state', () => {
    const { fixture, controller, el } = setup();

    controller.expectOne('/api/v1/packages').flush({}, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    expect(el.textContent).toContain('We could not load the packages');

    el.querySelector('button')?.click();
    controller.expectOne('/api/v1/packages').flush([]);
    fixture.detectChanges();

    expect(el.textContent).toContain('No packages are available right now');
    controller.verify();
  });
});
