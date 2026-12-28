import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { PluralPipe } from '@core/i18n/format.pipes';
import { CartStore } from '@domain/cart/cart.store';
import { MoneySummary } from '@shared/orders/money-summary/money-summary';

@Component({
  selector: 'app-cart-totals',
  imports: [MoneySummary, PluralPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block' },
  templateUrl: './cart-totals.html',
})
export class CartTotals {
  protected readonly cart = inject(CartStore);
}
