import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { LoginResponse, RegisterRequest, Role, Session } from './models/auth';

const STORAGE_KEY = 'rc_session';
const ROLES: Role[] = ['CUSTOMER', 'STAFF', 'ADMIN'];

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly state = signal<Session | null>(this.restore());

  readonly isLoggedIn = computed(() => this.state() !== null);
  readonly email = computed(() => this.state()?.email ?? null);
  readonly role = computed(() => this.state()?.role ?? null);
  readonly isAdmin = computed(() => this.state()?.role === 'ADMIN');

  login(email: string, password: string): Observable<Session> {
    return this.http.post<LoginResponse>('/api/v1/auth/login', { email, password }).pipe(
      map((res) => ({
        token: res.token,
        email: res.email,
        role: res.role,
        expiresAt: Date.now() + res.expiresInSeconds * 1000,
      })),
      tap((session) => this.save(session)),
    );
  }

  register(request: RegisterRequest): Observable<unknown> {
    return this.http.post('/api/v1/auth/register', request);
  }

  logout(): void {
    this.state.set(null);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // storage not available: nothing to clear
    }
  }

  /** Returns the token while it is still valid; clears an expired session. */
  getToken(): string | null {
    const session = this.state();
    if (!session) {
      return null;
    }
    if (session.expiresAt <= Date.now()) {
      this.logout();
      return null;
    }
    return session.token;
  }

  isAuthenticated(): boolean {
    return this.getToken() !== null;
  }

  landingPath(role: Role): string {
    return role === 'ADMIN' ? '/admin' : '/account';
  }

  private save(session: Session): void {
    this.state.set(session);
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      // session still works in memory for this page load
    }
  }

  private restore(): Session | null {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return null;
      }
      const s = JSON.parse(raw) as Partial<Session>;
      const valid =
        typeof s.token === 'string' &&
        typeof s.email === 'string' &&
        typeof s.expiresAt === 'number' &&
        s.expiresAt > Date.now() &&
        ROLES.includes(s.role as Role);
      return valid ? (s as Session) : null;
    } catch {
      return null;
    }
  }
}
