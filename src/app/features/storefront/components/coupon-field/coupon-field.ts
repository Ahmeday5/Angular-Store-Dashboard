import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { CheckoutStore } from '@domain/orders/checkout.store';

/** Adds a coupon to the order, or takes it off. The server decides whether it is accepted. */
@Component({
  selector: 'app-coupon-field',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './coupon-field.html',
})
export class CouponField {
  protected readonly checkout = inject(CheckoutStore);

  /** The code the server has accepted. */
  readonly applied = input.required<string | null>();

  protected apply(event: Event, field: HTMLInputElement): void {
    event.preventDefault();
    if (field.value.trim()) this.checkout.applyCoupon(field.value);
  }
}
