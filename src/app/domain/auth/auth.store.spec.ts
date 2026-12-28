import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '@core/config/api';
import { AuthStore } from './auth.store';

describe('AuthStore', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });

  function signIn(role: string) {
    const http = TestBed.inject(HttpTestingController);
    const failed = vi.fn();
    TestBed.inject(AuthStore)
      .login({ username: 'someone', password: 'secret' })
      .subscribe({ error: failed });
    http.expectOne(`${API_URL}/auth/login`).flush({ accessToken: 'token' });
    http.expectOne(`${API_URL}/auth/me`).flush({ firstName: 'Ann', lastName: 'Lee', role });
    return failed;
  }

  it('signs in admins, and keeps neither the password nor the token', () => {
    expect(signIn('admin')).not.toHaveBeenCalled();
    expect(TestBed.inject(AuthStore).isLoggedIn()).toBe(true);
    const saved = JSON.stringify({ ...sessionStorage, ...localStorage });
    expect(saved).toContain('Ann Lee');
    expect(saved).not.toMatch(/secret|token/);
  });

  it('refuses everyone else', () => {
    expect(signIn('user')).toHaveBeenCalledOnce();
    expect(TestBed.inject(AuthStore).isLoggedIn()).toBe(false);
  });

  it('ends the session after an hour', () => {
    signIn('admin');
    vi.useFakeTimers({ now: Date.now() + 61 * 60_000 });
    expect(TestBed.inject(AuthStore).isLoggedIn()).toBe(false);
    vi.useRealTimers();
  });

  it('ignores a broken saved session', () => {
    sessionStorage.setItem('halden.session', '{"name":"Eve","expiresAt":"never"}');
    expect(TestBed.inject(AuthStore).isLoggedIn()).toBe(false);
  });
});
