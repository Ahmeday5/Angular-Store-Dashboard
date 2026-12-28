import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Customer } from '@domain/orders/order.model';

/** Contact and delivery details of an order. */
@Component({
  selector: 'app-customer-details',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block' },
  templateUrl: './customer-details.html',
})
export class CustomerDetails {
  readonly customer = input.required<Customer>();
}
