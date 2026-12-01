import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NotFound } from './not-found';

describe('NotFound', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NotFound],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('tells the visitor the page does not exist and links home', () => {
    const fixture = TestBed.createComponent(NotFound);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Page not found');
    expect(el.querySelector('a[href="/"]')).not.toBeNull();
  });
});
