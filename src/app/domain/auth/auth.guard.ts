import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, RedirectFunction, Router } from '@angular/router';
import { AuthStore } from './auth.store';

export const authGuard: CanActivateChildFn = async (_route, state) => {
  const auth = inject(AuthStore);
  const router = inject(Router);
  await auth.ready();
  return auth.staff() !== null || loginPage(router, state.url);
};

/** For pages of the `admin` role. The server refuses their requests too. */
export const adminGuard: CanActivateFn = () =>
  inject(AuthStore).isAdmin() || inject(Router).createUrlTree(['/admin/orders']);

/** The first page each role works on. */
export const adminHome: RedirectFunction = async () => {
  const auth = inject(AuthStore);
  await auth.ready();
  return auth.staff()?.role === 'staff' ? 'orders' : 'dashboard';
};

/** Skips the sign-in page when there is already a session. */
export const guestGuard: CanActivateFn = async () => {
  const auth = inject(AuthStore);
  const router = inject(Router);
  await auth.ready();
  return auth.staff() === null || router.createUrlTree(['/admin']);
};

export function loginPage(router: Router, returnUrl: string) {
  return router.createUrlTree(['/login'], { queryParams: { returnUrl } });
}
