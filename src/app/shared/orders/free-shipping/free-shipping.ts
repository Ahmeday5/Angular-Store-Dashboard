import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { MoneyPipe } from '@core/i18n/format.pipes';

/** How close the cart is to free shipping. */
@Component({
  selector: 'app-free-shipping',
  imports: [MoneyPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './free-shipping.html',
  styleUrl: './free-shipping.scss',
  host: { class: 'd-block' },
})
export class FreeShipping {
  /** Still to spend. */
  readonly missing = input.required<number>();
  readonly goal = input.required<number>();

  protected readonly percent = computed(() =>
    Math.max(0, Math.min(100, (1 - this.missing() / this.goal()) * 100)),
  );
}
