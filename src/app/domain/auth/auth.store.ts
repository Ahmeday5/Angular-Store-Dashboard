import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom, map, Observable, tap } from 'rxjs';
import { SessionInfo } from '@contract/api';
import { API_URL } from '@core/config/api';
import { DataChanges } from '@core/sync/data-changes';

export interface CustomerCredentials {
  email: string;
  password: string;
}

export interface NewAccount extends CustomerCredentials {
  name: string;
}

export interface Credentials {
  username: string;
  password: string;
}

/**
 * Who is signed in, as the server sees it. The session itself is a cookie that scripts cannot
 * read, and the server checks it again on every request.
 */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly http = inject(HttpClient);
  private readonly changes = inject(DataChanges);
  private readonly session = signal<SessionInfo>({ account: null, staff: null });
  private loading: Promise<void> | null = null;

  /** The shopper's own account. Shopping works without one. */
  readonly account = computed(() => this.session().account);
  readonly staff = computed(() => this.session().staff);
  /** The other role, `staff`, only handles orders and customers. */
  readonly isAdmin = computed(() => this.staff()?.role === 'admin');
  readonly userName = computed(() => this.staff()?.name ?? '');

  constructor() {
    this.changes.fromOtherTabs('session').subscribe(() => (this.loading = this.load()));
  }

  /** Resolves once the session is known. Asks again when the last attempt failed. */
  ready(): Promise<void> {
    return (this.loading ??= this.load());
  }

  register(account: NewAccount): Observable<void> {
    return this.http.post<SessionInfo>(`${API_URL}/account/register`, account).pipe(
      tap((session) => this.use(session)),
      map(() => undefined),
    );
  }

  /** Brings back the cart, orders and addresses of the account. */
  signIn(credentials: CustomerCredentials): Observable<void> {
    return this.http.post<SessionInfo>(`${API_URL}/account/login`, credentials).pipe(
      tap((session) => this.use(session)),
      map(() => undefined),
    );
  }

  signOut(): Observable<void> {
    return this.http
      .post<void>(`${API_URL}/account/logout`, null)
      .pipe(tap(() => this.use({ account: null, staff: null })));
  }

  /** Deletes everything the server keeps for this visitor, account included. */
  forget(): Observable<void> {
    return this.http
      .delete<void>(`${API_URL}/session`)
      .pipe(tap(() => this.use({ account: null, staff: null })));
  }

  login(credentials: Credentials): Observable<void> {
    return this.http.post<SessionInfo>(`${API_URL}/admin/login`, credentials).pipe(
      tap((session) => this.use(session)),
      map(() => undefined),
    );
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${API_URL}/admin/logout`, null).pipe(tap(() => this.expire()));
  }

  /** The server no longer accepts the staff session. */
  expire(): void {
    this.use({ ...this.session(), staff: null });
  }

  private use(session: SessionInfo): void {
    this.session.set(session);
    this.loading = Promise.resolve();
    this.changes.announce('session');
  }

  private async load(): Promise<void> {
    try {
      this.session.set(await firstValueFrom(this.http.get<SessionInfo>(`${API_URL}/session`)));
    } catch {
      this.loading = null;
    }
  }
}
