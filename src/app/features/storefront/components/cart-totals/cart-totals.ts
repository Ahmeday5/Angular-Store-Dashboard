import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Loadable } from '@core/http/loadable';
import { CurrencyStore } from '@core/i18n/currency.store';
import { PluralPipe } from '@core/i18n/format.pipes';
import { Formatter } from '@core/i18n/formatter';
import { CartStore } from '@domain/cart/cart.store';
import { CheckoutStore } from '@domain/orders/checkout.store';
import { Quote } from '@domain/orders/order.model';
import { ShopConfigStore } from '@domain/shop/shop-config.store';
import { FreeShipping } from '@shared/orders/free-shipping/free-shipping';
import { MoneySummary } from '@shared/orders/money-summary/money-summary';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { CouponField } from '../coupon-field/coupon-field';

/** Coupon, free shipping and totals, as the server works them out. */
@Component({
  selector: 'app-cart-totals',
  imports: [
    CouponField,
    ErrorState,
    FreeShipping,
    MoneySummary,
    PluralPipe,
    Skeleton,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block' },
  templateUrl: './cart-totals.html',
})
export class CartTotals {
  protected readonly cart = inject(CartStore);
  protected readonly currency = inject(CurrencyStore);
  protected readonly format = inject(Formatter);
  protected readonly checkout = inject(CheckoutStore);
  private readonly shop = inject(ShopConfigStore);

  readonly quote = input.required<Loadable<Quote | null>>();

  protected readonly freeFrom = computed(() => this.shop.config()?.freeShippingFrom);
}
