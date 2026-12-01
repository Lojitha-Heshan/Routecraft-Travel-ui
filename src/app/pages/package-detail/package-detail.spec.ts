import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { PackageDetail } from './package-detail';

describe('PackageDetail', () => {
  function setup(id: string) {
    TestBed.configureTestingModule({
      imports: [PackageDetail],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id }) } },
        },
      ],
    });
    const fixture = TestBed.createComponent(PackageDetail);
    const controller = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    return { fixture, controller, el: fixture.nativeElement as HTMLElement };
  }

  it('says the package is not available when the id is not a number', () => {
    const { fixture, controller, el } = setup('abc');
    fixture.detectChanges();

    expect(el.textContent).toContain('This package is not available');
    controller.verify(); // no request was made
  });

  it('shows a loaded package and renders its text as plain text, not HTML', () => {
    const { fixture, controller, el } = setup('1');

    controller.expectOne('/api/v1/packages/1').flush({
      id: 1,
      title: 'Hill Country Escape',
      description: 'Hello <b>bold</b>',
      durationDays: 3,
      destinations: ['Kandy', 'Ella'],
      inclusions: ['Fuel'],
      exclusions: [],
      indicativePrice: 64750,
      currency: 'LKR',
      priceNote: 'Indicative price only',
      published: true,
      updatedAt: '2026-12-01T00:00:00',
    });
    fixture.detectChanges();

    expect(el.querySelector('h1')?.textContent).toContain('Hill Country Escape');
    expect(el.querySelector('.description')?.textContent).toContain('<b>bold</b>');
    expect(el.querySelector('.description b')).toBeNull(); // not turned into real HTML
    expect(el.textContent).toContain('64,750');
    controller.verify();
  });
});
