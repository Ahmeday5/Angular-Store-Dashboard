import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { MoneyPipe } from '@core/i18n/format.pipes';

/** Subtotal, discounts and total, for a cart or a placed order. */
@Component({
  selector: 'app-money-summary',
  imports: [MoneyPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './money-summary.html',
})
export class MoneySummary {
  /** Before discounts. */
  readonly subtotal = input.required<number>();
  readonly total = input.required<number>();
  /** Replaces the word "Subtotal". */
  readonly label = input<string>();

  protected readonly savings = computed(() => this.subtotal() - this.total());
}
