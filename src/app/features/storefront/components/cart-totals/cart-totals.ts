import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CartStore } from '@domain/cart/cart.store';

@Component({
  selector: 'app-cart-totals',
  imports: [CurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block' },
  templateUrl: './cart-totals.html',
})
export class CartTotals {
  protected readonly cart = inject(CartStore);
}
