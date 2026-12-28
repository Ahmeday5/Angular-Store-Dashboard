import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { map, Observable, switchMap, tap } from 'rxjs';
import { API_URL } from '@core/config/api';
import { ApiError } from '@core/http/api-error';
import { parseJson, readItem, writeItem } from '@core/storage/browser-storage';

const AUTH_URL = `${API_URL}/auth`;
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
            throw new ApiError('errors.forbidden', 403);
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
    writeItem(STORAGE_KEY, session && JSON.stringify(session), () => sessionStorage);
  }
}

function readSession(): Session | null {
  const saved = parseJson(readItem(STORAGE_KEY, () => sessionStorage)) as
    Partial<Session> | null | undefined;
  return typeof saved?.name === 'string' && typeof saved.expiresAt === 'number'
    ? { name: saved.name, expiresAt: saved.expiresAt }
    : null;
}
