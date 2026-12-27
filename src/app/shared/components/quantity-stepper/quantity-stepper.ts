import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

@Component({
  selector: 'app-quantity-stepper',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-inline-flex align-items-center border rounded', role: 'group' },
  template: `
    <button
      type="button"
      class="btn btn-icon border-0"
      aria-label="Decrease quantity"
      [class.disabled]="value() <= 1"
      [attr.aria-disabled]="value() <= 1"
      (click)="step(-1)"
    >
      <i class="bi bi-dash" aria-hidden="true"></i>
    </button>
    <output class="value text-center fw-semibold tabular" aria-live="polite">{{ value() }}</output>
    <button
      type="button"
      class="btn btn-icon border-0"
      aria-label="Increase quantity"
      [class.disabled]="value() >= max()"
      [attr.aria-disabled]="value() >= max()"
      (click)="step(1)"
    >
      <i class="bi bi-plus" aria-hidden="true"></i>
    </button>
  `,
  styles: `
    .value {
      min-width: 2rem;
    }
  `,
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
