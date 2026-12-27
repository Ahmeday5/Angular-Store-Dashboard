import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { ApiError } from '../models/api-error.model';

export const apiErrorInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(
    catchError((error: unknown) =>
      throwError(() =>
        error instanceof HttpErrorResponse
          ? new ApiError(messageFor(error.status), error.status)
          : error,
      ),
    ),
  );

function messageFor(status: number): string {
  if (status === 0) return 'Could not reach the server. Check your connection and try again.';
  if (status === 404) return 'We could not find what you were looking for.';
  if (status === 429) return 'Too many requests. Wait a moment and try again.';
  if (status >= 500) return 'The product service is having trouble. Try again shortly.';
  return 'The request could not be completed.';
}
