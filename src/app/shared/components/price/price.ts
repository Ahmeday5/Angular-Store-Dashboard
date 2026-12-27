import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { listPrice } from '../../../core/utils/pricing';

/** Current price, with the pre-discount price struck through when there is one. */
@Component({
  selector: 'app-price',
  imports: [CurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-flex flex-wrap align-items-baseline column-gap-2' },
  template: `
    <span class="fw-semibold tabular">{{ amount() | currency }}</span>
    @if (original(); as original) {
      <s class="small text-secondary tabular">
        <span class="visually-hidden">Was </span>{{ original | currency }}
      </s>
    }
  `,
})
export class Price {
  readonly amount = input.required<number>();
  readonly discountPercentage = input(0);

  protected readonly original = computed(() => {
    const original = listPrice(this.amount(), this.discountPercentage());
    return original > this.amount() ? original : null;
  });
}
