import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { LOCAL_PRICES } from '@core/i18n/currency.store';
import { ShopConfigStore } from '@domain/shop/shop-config.store';
import { CompareStore } from '@domain/catalog/compare.store';
import { Brand } from '@shared/ui/brand/brand';
import { Tour, TourStep } from '@shared/ui/tour/tour';
import { Assistant } from './assistant/assistant';
import { CartDrawer } from './cart-drawer/cart-drawer';
import { CompareBar } from './compare-bar/compare-bar';
import { FOOTER_GROUPS } from './footer-links';
import { StorefrontHeader } from './storefront-header/storefront-header';

const TOUR: readonly TourStep[] = ['search', 'preferences', 'cart', 'assistant', 'admin'].map(
  (target) => ({
    target,
    title: `tour.store.${target}.title`,
    body: `tour.store.${target}.body`,
  }),
);

@Component({
  selector: 'app-storefront-layout',
  imports: [
    Assistant,
    Brand,
    CartDrawer,
    CompareBar,
    RouterLink,
    RouterOutlet,
    StorefrontHeader,
    Tour,
    TranslocoPipe,
  ],
  providers: [{ provide: LOCAL_PRICES, useValue: true }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './storefront-layout.html',
  styleUrl: './storefront-layout.scss',
})
export class StorefrontLayout {
  protected readonly groups = FOOTER_GROUPS;
  protected readonly compare = inject(CompareStore);
  protected readonly tour = TOUR;
  protected readonly touring = signal(false);

  constructor() {
    // Brings the exchange rates, which prices on every page may need.
    inject(ShopConfigStore);
  }

  protected skipTo(target: HTMLElement, event: Event): void {
    event.preventDefault();
    target.focus();
  }
}
