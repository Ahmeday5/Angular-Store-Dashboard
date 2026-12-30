import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { ApiFailure } from '@contract/api';
import { ApiError } from './api-error';

/** Problems with a message of their own. The others are described by their status. */
const MESSAGES: Record<string, string> = {
  accounts_unavailable: 'errors.accountsUnavailable',
  already_reviewed: 'errors.alreadyReviewed',
  assistant_unavailable: 'errors.assistantUnavailable',
  assistant_unclear: 'errors.assistantUnclear',
  cart_empty: 'errors.cartEmpty',
  code_taken: 'errors.codeTaken',
  coupon_below_minimum: 'errors.couponBelowMinimum',
  coupon_expired: 'errors.couponExpired',
  coupon_unknown: 'errors.couponUnknown',
  coupon_used_up: 'errors.couponUsedUp',
  email_taken: 'errors.emailTaken',
  forbidden: 'errors.forbidden',
  image_expected: 'errors.imageExpected',
  image_too_large: 'errors.imageTooLarge',
  limit_reached: 'errors.limitReached',
  out_of_stock: 'errors.outOfStock',
  payment_declined: 'errors.paymentDeclined',
  price_changed: 'errors.priceChanged',
  status_not_allowed: 'errors.statusNotAllowed',
  wrong_credentials: 'errors.wrongCredentials',
};

export const apiErrorInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(
    catchError((error: unknown) =>
      throwError(() => (error instanceof HttpErrorResponse ? toApiError(error) : error)),
    ),
  );

function toApiError({ status, error }: HttpErrorResponse): ApiError {
  const { error: code, fields } = (error ?? {}) as Partial<ApiFailure>;
  if (typeof code !== 'string') return new ApiError(messageKeyFor(status), status);
  return new ApiError(MESSAGES[code] ?? messageKeyFor(status), status, code, fields);
}

function messageKeyFor(status: number): string {
  // Without a connection, the worker that keeps the offline copy answers with 504.
  if (status === 0 || status === 504) return 'errors.offline';
  if (status === 404) return 'errors.notFound';
  if (status === 429) return 'errors.tooMany';
  return status >= 500 ? 'errors.server' : 'errors.request';
}
