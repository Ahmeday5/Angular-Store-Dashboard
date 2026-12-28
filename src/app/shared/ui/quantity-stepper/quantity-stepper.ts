import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { NumberPipe } from '@core/i18n/format.pipes';

@Component({
  selector: 'app-quantity-stepper',
  imports: [NumberPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-inline-flex align-items-center border rounded', role: 'group' },
  templateUrl: './quantity-stepper.html',
  styleUrl: './quantity-stepper.scss',
})
export class QuantityStepper {
  readonly value = model.required<number>();
  /** With 0, the last step down shows a bin, since it removes the product. */
  readonly min = input<0 | 1>(1);
  readonly max = input.required<number>();

  protected readonly removes = computed(() => this.min() === 0 && this.value() === 1);

  /** Buttons at a limit are only marked disabled: really disabling them would drop focus. */
  protected step(change: number): void {
    const next = this.value() + change;
    if (next >= this.min() && next <= this.max()) this.value.set(next);
  }
}
