import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CartStore } from '../../../../core/state/cart.store';

@Component({
  selector: 'app-cart-totals',
  imports: [CurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block' },
  template: `
    <dl class="tabular mb-4">
      <div class="d-flex justify-content-between mb-2">
        <dt class="fw-normal">
          Subtotal ({{ cart.count() }} {{ cart.count() === 1 ? 'item' : 'items' }})
        </dt>
        <dd class="mb-0">{{ cart.subtotal() | currency }}</dd>
      </div>
      @if (cart.savings() >= 0.01) {
        <div class="d-flex justify-content-between text-success">
          <dt class="fw-normal">Discounts</dt>
          <dd class="mb-0">−{{ cart.savings() | currency }}</dd>
        </div>
      }
      <div class="d-flex justify-content-between border-top fs-5 fw-semibold mt-3 pt-3">
        <dt>Total</dt>
        <dd class="mb-0">{{ cart.total() | currency }}</dd>
      </div>
    </dl>
  `,
})
export class CartTotals {
  protected readonly cart = inject(CartStore);
}
