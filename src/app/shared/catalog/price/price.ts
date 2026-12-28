import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { MoneyPipe } from '@core/i18n/format.pipes';
import { listPrice } from '@domain/catalog/pricing';

/** Current price, with the pre-discount price struck through when there is one. */
@Component({
  selector: 'app-price',
  imports: [MoneyPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-flex flex-wrap align-items-baseline column-gap-2' },
  templateUrl: './price.html',
})
export class Price {
  readonly amount = input.required<number>();
  readonly discountPercentage = input(0);

  protected readonly original = computed(() => {
    const original = listPrice(this.amount(), this.discountPercentage());
    return original > this.amount() ? original : null;
  });
}
