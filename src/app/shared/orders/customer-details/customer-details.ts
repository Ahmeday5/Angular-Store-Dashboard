import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Order } from '@domain/orders/order.model';

/** Contact, delivery and payment details of an order. */
@Component({
  selector: 'app-customer-details',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block' },
  templateUrl: './customer-details.html',
})
export class CustomerDetails {
  readonly order = input.required<Order>();
}
