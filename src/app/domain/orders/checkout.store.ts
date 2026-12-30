import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, of, throwError } from 'rxjs';
import { ApiError } from '@core/http/api-error';
import { Loadable, loadable } from '@core/http/loadable';
import { CartStore } from '@domain/cart/cart.store';
import { Quote, ShippingMethod } from './order.model';
import { OrdersService } from './orders.service';

/** Choices made in the cart and kept until the order is placed. */
@Injectable({ providedIn: 'root' })
export class CheckoutStore {
  readonly shippingMethod = signal<ShippingMethod>('standard');
  readonly couponCode = signal<string | null>(null);
  /** Translation key of why the last coupon was refused. */
  readonly couponProblem = signal('');

  applyCoupon(code: string): void {
    this.couponProblem.set('');
    this.couponCode.set(code.trim().toUpperCase() || null);
  }

  refuseCoupon(messageKey: string): void {
    this.couponProblem.set(messageKey);
    this.couponCode.set(null);
  }

  reset(): void {
    this.shippingMethod.set('standard');
    this.applyCoupon('');
  }
}

/**
 * What the cart costs, worked out by the server and kept up to date. Null for an empty cart.
 * Call it from an injection context.
 */
export function cartQuote(): Loadable<Quote | null> {
  const orders = inject(OrdersService);
  const cart = inject(CartStore);
  const checkout = inject(CheckoutStore);

  const params = computed(() => ({
    shippingMethod: checkout.shippingMethod(),
    couponCode: checkout.couponCode(),
    lines: cart.lines().map(({ product, quantity }) => [product.id, product.price, quantity]),
  }));
  return loadable(
    params,
    ({ shippingMethod, couponCode, lines }) => {
      if (lines.length === 0) return of(null);
      return orders.quote({ shippingMethod, couponCode }).pipe(
        catchError((error: unknown) => {
          if (!(error instanceof ApiError) || !error.fields.includes('couponCode')) {
            return throwError(() => error);
          }
          // Removing the coupon asks for a new quote, which replaces this one.
          checkout.refuseCoupon(error.messageKey);
          return orders.quote({ shippingMethod, couponCode: null });
        }),
      );
    },
    { keepPrevious: true },
  );
}
