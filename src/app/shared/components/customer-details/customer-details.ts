import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Customer } from '../../../core/models/order.model';

/** Contact and delivery details of an order. */
@Component({
  selector: 'app-customer-details',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block' },
  template: `
    <dl class="vstack gap-3 text-break mb-0">
      <div>
        <dt class="small fw-normal text-secondary">Name</dt>
        <dd class="mb-0">
          <bdi>{{ customer().name }}</bdi>
        </dd>
      </div>
      <div>
        <dt class="small fw-normal text-secondary">Contact</dt>
        <dd class="mb-0">{{ customer().email }}</dd>
        <dd class="tabular mb-0">{{ customer().phone }}</dd>
      </div>
      <div>
        <dt class="small fw-normal text-secondary">Delivery address</dt>
        <dd class="mb-0">
          <bdi>{{ customer().address }}</bdi>
        </dd>
        <dd class="mb-0">
          <bdi>{{ customer().city }}</bdi>
        </dd>
      </div>
      <div>
        <dt class="small fw-normal text-secondary">Payment</dt>
        <dd class="mb-0">Cash on delivery</dd>
      </div>
    </dl>
  `,
})
export class CustomerDetails {
  readonly customer = input.required<Customer>();
}
