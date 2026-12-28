import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Order } from '@domain/orders/order.model';
import { ImageFallback } from '@shared/directives/image-fallback';

/** The products in an order, with its totals. */
@Component({
  selector: 'app-order-items',
  imports: [CurrencyPipe, ImageFallback, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block' },
  templateUrl: './order-items.html',
  styleUrl: './order-items.scss',
})
export class OrderItems {
  readonly order = input.required<Order>();
  /** Where product links lead, e.g. `/shop/product`. */
  readonly productPath = input.required<string>();

  protected readonly savings = computed(() => this.order().subtotal - this.order().total);
}
