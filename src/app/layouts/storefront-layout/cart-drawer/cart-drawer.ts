import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { MoneyPipe, PluralPipe } from '@core/i18n/format.pipes';
import { CartStore } from '@domain/cart/cart.store';
import { ShopConfigStore } from '@domain/shop/shop-config.store';
import { CartDrawerStore } from '@shared/cart/cart-drawer.store';
import { ImageFallback } from '@shared/directives/image-fallback';
import { FreeShipping } from '@shared/orders/free-shipping/free-shipping';
import { Drawer } from '@shared/ui/drawer/drawer';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { QuantityStepper } from '@shared/ui/quantity-stepper/quantity-stepper';

/** The cart beside the page. Opens when something is added, and from the header. */
@Component({
  selector: 'app-cart-drawer',
  imports: [
    Drawer,
    EmptyState,
    FreeShipping,
    ImageFallback,
    MoneyPipe,
    PluralPipe,
    QuantityStepper,
    RouterLink,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cart-drawer.html',
  styleUrl: './cart-drawer.scss',
})
export class CartDrawer {
  protected readonly cart = inject(CartStore);
  protected readonly drawer = inject(CartDrawerStore);
  private readonly shop = inject(ShopConfigStore);

  /** Without a coupon, which only the cart page knows about. */
  protected readonly shipping = computed(() => {
    const goal = this.shop.config()?.freeShippingFrom;
    return goal ? { goal, missing: Math.max(0, goal - this.cart.total()) } : null;
  });
}
