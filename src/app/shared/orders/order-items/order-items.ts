import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MoneyPipe, NumberPipe } from '@core/i18n/format.pipes';
import { Order } from '@domain/orders/order.model';
import { ImageFallback } from '@shared/directives/image-fallback';
import { MoneySummary } from '../money-summary/money-summary';

/** The products in an order, with its totals. */
@Component({
  selector: 'app-order-items',
  imports: [ImageFallback, MoneyPipe, MoneySummary, NumberPipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block' },
  templateUrl: './order-items.html',
  styleUrl: './order-items.scss',
})
export class OrderItems {
  readonly order = input.required<Order>();
  /** Where product links lead, e.g. `/shop/product`. */
  readonly productPath = input.required<string>();
}
