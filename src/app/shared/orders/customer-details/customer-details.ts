import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Customer } from '@domain/orders/order.model';

/** Contact and delivery details of an order. */
@Component({
  selector: 'app-customer-details',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block' },
  templateUrl: './customer-details.html',
})
export class CustomerDetails {
  readonly customer = input.required<Customer>();
}
