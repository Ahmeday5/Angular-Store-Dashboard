import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { Coupon } from '@contract/api';
import { API_URL } from '@core/config/api';
import { DataChanges } from '@core/sync/data-changes';

export type { Coupon };
export type CouponDraft = Omit<Coupon, 'code' | 'uses'>;

export const COUPON_KINDS = ['percent', 'fixed', 'shipping'] as const satisfies Coupon['kind'][];

export type CouponState = 'active' | 'paused' | 'expired' | 'usedUp';

const COUPONS_URL = `${API_URL}/admin/coupons`;

export function couponState(coupon: Coupon, now = Date.now()): CouponState {
  if (coupon.expiresAt !== null && Date.parse(coupon.expiresAt) <= now) return 'expired';
  if (coupon.maxUses !== null && coupon.uses >= coupon.maxUses) return 'usedUp';
  return coupon.active ? 'active' : 'paused';
}

/** Coupons as the admin area manages them. */
@Injectable({ providedIn: 'root' })
export class CouponsService {
  private readonly http = inject(HttpClient);
  private readonly changes = inject(DataChanges);

  readonly version = this.changes.version('coupons');

  list(): Observable<Coupon[]> {
    return this.http.get<Coupon[]>(COUPONS_URL);
  }

  create(code: string, draft: CouponDraft): Observable<Coupon> {
    return this.http.post<Coupon>(urlOf(code), draft).pipe(tap(() => this.changed()));
  }

  update(code: string, draft: CouponDraft): Observable<Coupon> {
    return this.http.put<Coupon>(urlOf(code), draft).pipe(tap(() => this.changed()));
  }

  delete(code: string): Observable<void> {
    return this.http.delete<void>(urlOf(code)).pipe(tap(() => this.changed()));
  }

  private changed(): void {
    this.changes.announce('coupons');
  }
}

function urlOf(code: string): string {
  return `${COUPONS_URL}/${encodeURIComponent(code)}`;
}
