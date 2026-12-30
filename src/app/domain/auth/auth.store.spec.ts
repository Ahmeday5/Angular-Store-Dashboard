import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '@core/config/api';
import { AuthStore } from './auth.store';

describe('AuthStore', () => {
  let http: HttpTestingController;
  let auth: AuthStore;
  const staff = { name: 'Ann Lee', role: 'admin' as const };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthStore);
  });

  it('signs in staff, and saves nothing in the browser', () => {
    auth.login({ username: 'ann', password: 'secret' }).subscribe();
    http.expectOne(`${API_URL}/admin/login`).flush({ account: null, staff });
    expect(auth.staff()).toEqual(staff);
    expect(JSON.stringify({ ...sessionStorage, ...localStorage })).toBe('{}');
  });

  it('stays signed out when the server refuses', () => {
    const failed = vi.fn();
    auth.login({ username: 'ann', password: 'wrong' }).subscribe({ error: failed });
    http
      .expectOne(`${API_URL}/admin/login`)
      .flush({ error: 'wrong_credentials' }, { status: 401, statusText: 'Unauthorized' });
    expect(failed).toHaveBeenCalledOnce();
    expect(auth.staff()).toBeNull();
  });

  it('asks for the session once, and again after a failure', async () => {
    const first = Promise.all([auth.ready(), auth.ready()]);
    http.expectOne(`${API_URL}/session`).error(new ProgressEvent('offline'));
    await first;
    const second = auth.ready();
    http.expectOne(`${API_URL}/session`).flush({ account: null, staff });
    await second;
    await auth.ready();
    http.verify();
    expect(auth.userName()).toBe('Ann Lee');
  });

  it('ends only the staff session when it expires', () => {
    const account = { name: 'Sam', email: 'sam@example.com' };
    auth.signIn({ email: account.email, password: 'long enough' }).subscribe();
    http.expectOne(`${API_URL}/account/login`).flush({ account, staff });
    auth.expire();
    expect(auth.staff()).toBeNull();
    expect(auth.account()).toEqual(account);
  });
});
