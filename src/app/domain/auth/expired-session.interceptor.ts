import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { ApiError } from '@core/http/api-error';
import { loginPage } from './auth.guard';
import { AuthStore } from './auth.store';

/** Goes back to the sign-in page when the session ends while an admin page is open. */
export const expiredSessionInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthStore);
  const router = inject(Router);
  return next(req).pipe(
    tap({
      error: (error: unknown) => {
        if (!(error instanceof ApiError) || error.code !== 'sign_in_required') return;
        if (!auth.staff()) return;
        auth.expire();
        void router.navigateByUrl(loginPage(router, router.url));
      },
    }),
  );
};
