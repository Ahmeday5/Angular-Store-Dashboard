import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API_URL } from '@core/config/api';
import { DataChanges } from '@core/sync/data-changes';
import { CustomerDetails, Order, PaymentMethod, Quote, ShippingMethod } from './order.model';

const ORDERS_URL = `${API_URL}/orders`;

export interface CheckoutChoices {
  shippingMethod: ShippingMethod;
  couponCode: string | null;
}

export interface NewOrder extends CheckoutChoices {
  /** The same for every attempt at one order, so a retry cannot place it twice. */
  requestId: string;
  paymentMethod: PaymentMethod;
  customer: CustomerDetails;
  /** The total on screen. The server refuses the order if it is no longer right. */
  expectedTotal: number;
}

/** Sent to other tabs with a new order. */
export type PlacedOrder = Pick<Order, 'id' | 'total'>;

/** The visitor's own orders. */
@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly http = inject(HttpClient);
  private readonly changes = inject(DataChanges);

  readonly version = this.changes.version('orders');

  /** Newest first. */
  list(): Observable<Order[]> {
    return this.http.get<Order[]>(ORDERS_URL);
  }

  get(id: string): Observable<Order> {
    return this.http.get<Order>(`${ORDERS_URL}/${encodeURIComponent(id)}`);
  }

  /** What the cart costs with these choices. */
  quote(choices: CheckoutChoices): Observable<Quote> {
    return this.http.post<Quote>(`${API_URL}/checkout/quote`, choices);
  }

  /** Buys what is in the cart, which the server then empties. */
  place(order: NewOrder): Observable<Order> {
    return this.http.post<Order>(ORDERS_URL, order).pipe(
      tap(({ id, total }) => {
        this.changes.announce('orders', { id, total } satisfies PlacedOrder);
        this.changes.announce('catalog');
        this.changes.announce('cart');
      }),
    );
  }

  /** A test payment, which the visitor decides the result of. */
  pay(id: string, outcome: 'approve' | 'decline'): Observable<Order> {
    return this.http
      .post<Order>(`${ORDERS_URL}/${id}/pay`, { outcome })
      .pipe(tap(() => this.changes.announce('orders')));
  }

  /** Puts the products back in stock. */
  cancel(id: string): Observable<Order> {
    return this.http.post<Order>(`${ORDERS_URL}/${id}/cancel`, null).pipe(
      tap(() => {
        this.changes.announce('orders');
        this.changes.announce('catalog');
      }),
    );
  }

  /** Adds the same products to the cart. */
  reorder(id: string): Observable<void> {
    return this.http
      .post<void>(`${ORDERS_URL}/${id}/reorder`, null)
      .pipe(tap(() => this.changes.announce('cart')));
  }
}
