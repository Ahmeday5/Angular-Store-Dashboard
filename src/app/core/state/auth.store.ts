import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { map, Observable, switchMap, tap } from 'rxjs';
import { ApiError } from '../models/api-error.model';

const AUTH_URL = 'https://dummyjson.com/auth';
const STORAGE_KEY = 'halden.session';
const SESSION_MINUTES = 60;

export interface Credentials {
  username: string;
  password: string;
}

interface Session {
  name: string;
  /** Milliseconds since the epoch. */
  expiresAt: number;
}

interface CurrentUser {
  firstName: string;
  lastName: string;
  role: string;
}

/**
 * The admin session, kept until it expires or the tab closes. It only controls what this app shows:
 * a real product would also check every request on the server.
 */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly http = inject(HttpClient);
  private readonly session = signal(readSession());

  readonly userName = computed(() => this.session()?.name ?? '');

  /** A method rather than a signal, because the answer changes as time passes. */
  isLoggedIn(): boolean {
    const session = this.session();
    return session !== null && session.expiresAt > Date.now();
  }

  login(credentials: Credentials): Observable<void> {
    return this.http
      .post<{
        accessToken: string;
      }>(`${AUTH_URL}/login`, { ...credentials, expiresInMins: SESSION_MINUTES })
      .pipe(
        // The sign-in response leaves out the role, so it is read from the profile.
        switchMap(({ accessToken }) =>
          this.http.get<CurrentUser>(`${AUTH_URL}/me`, {
            headers: { Authorization: `Bearer ${accessToken}` },
          }),
        ),
        tap((user) => {
          if (user.role !== 'admin') {
            throw new ApiError('This account does not have access to the admin area.', 403);
          }
          this.save({
            name: `${user.firstName} ${user.lastName}`,
            expiresAt: Date.now() + SESSION_MINUTES * 60_000,
          });
        }),
        map(() => undefined),
      );
  }

  logout(): void {
    this.save(null);
  }

  private save(session: Session | null): void {
    this.session.set(session);
    try {
      if (session) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      else sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Storage is blocked: the session still lasts until the page closes.
    }
  }
}

function readSession(): Session | null {
  try {
    const saved = JSON.parse(
      sessionStorage.getItem(STORAGE_KEY) ?? 'null',
    ) as Partial<Session> | null;
    return typeof saved?.name === 'string' && typeof saved.expiresAt === 'number'
      ? { name: saved.name, expiresAt: saved.expiresAt }
      : null;
  } catch {
    return null;
  }
}
