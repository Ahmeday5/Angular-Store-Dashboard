import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { ApiError } from './api-error';

export const apiErrorInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(
    catchError((error: unknown) =>
      throwError(() =>
        error instanceof HttpErrorResponse
          ? new ApiError(messageKeyFor(error.status), error.status)
          : error,
      ),
    ),
  );

function messageKeyFor(status: number): string {
  if (status === 0) return 'errors.offline';
  if (status === 404) return 'errors.notFound';
  if (status === 429) return 'errors.tooMany';
  return status >= 500 ? 'errors.server' : 'errors.request';
}
