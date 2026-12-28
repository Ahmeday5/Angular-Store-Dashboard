import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

@Component({
  selector: 'app-quantity-stepper',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-inline-flex align-items-center border rounded', role: 'group' },
  templateUrl: './quantity-stepper.html',
  styleUrl: './quantity-stepper.scss',
})
export class QuantityStepper {
  readonly value = model.required<number>();
  readonly max = input.required<number>();

  /** Buttons at a limit are only marked disabled: really disabling them would drop focus. */
  protected step(change: number): void {
    const next = this.value() + change;
    if (next >= 1 && next <= this.max()) this.value.set(next);
  }
}
