import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { MoneyPipe } from '@core/i18n/format.pipes';
import { OrderAmounts } from '@domain/orders/order.model';

/** Every step from the subtotal to the total, for a cart or a placed order. */
@Component({
  selector: 'app-money-summary',
  imports: [MoneyPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './money-summary.html',
})
export class MoneySummary {
  readonly amounts = input.required<OrderAmounts & { couponCode: string | null }>();
  /** Replaces the word "Subtotal". */
  readonly label = input<string>();

  protected readonly discounts = computed(
    () => this.amounts().subtotal - this.amounts().itemsTotal,
  );
}
