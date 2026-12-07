import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ConnectivityService, SLOW_AFTER_MS } from './connectivity.service';
import { connectivityInterceptor } from './connectivity.interceptor';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('connectivityInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let connectivity: ConnectivityService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([connectivityInterceptor])),
        provideHttpClientTesting(),
        { provide: SLOW_AFTER_MS, useValue: 20 },
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
    connectivity = TestBed.inject(ConnectivityService);
  });

  it('flags a slow request and clears the flag when it finishes', async () => {
    http.get('/api/v1/packages').subscribe();
    const req = controller.expectOne('/api/v1/packages');
    await wait(60);
    expect(connectivity.slowResponse()).toBe(true);
    req.flush([]);
    expect(connectivity.slowResponse()).toBe(false);
  });

  it('does not flag a quick request', async () => {
    http.get('/api/v1/packages').subscribe();
    controller.expectOne('/api/v1/packages').flush([]);
    await wait(60);
    expect(connectivity.slowResponse()).toBe(false);
  });

  it('does not time requests that are not for our API', async () => {
    http.get('https://example.com/x').subscribe();
    const req = controller.expectOne('https://example.com/x');
    await wait(60);
    expect(connectivity.slowResponse()).toBe(false);
    req.flush({});
  });

  it('reports the server as unreachable after a network failure or gateway error', () => {
    http.get('/api/v1/packages').subscribe({ error: () => undefined });
    controller.expectOne('/api/v1/packages').error(new ProgressEvent('error'));
    expect(connectivity.serverUnreachable()).toBe(true);

    http.get('/api/v1/packages').subscribe({ error: () => undefined });
    controller.expectOne('/api/v1/packages').flush({}, { status: 503, statusText: 'Unavailable' });
    expect(connectivity.serverUnreachable()).toBe(true);
  });

  it('reports the server as reachable again after any real answer, even an error', () => {
    connectivity.serverUnreachable.set(true);
    http.get('/api/v1/packages').subscribe({ error: () => undefined });
    controller.expectOne('/api/v1/packages').flush({}, { status: 500, statusText: 'Server Error' });
    expect(connectivity.serverUnreachable()).toBe(false);
  });
});
