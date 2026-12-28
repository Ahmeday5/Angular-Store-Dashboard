import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OrdersStore } from '../../../core/state/orders.store';
import { CustomerDetails } from '../../../shared/components/customer-details/customer-details';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { OrderItems } from '../../../shared/components/order-items/order-items';
import { OrderStatusBadge } from '../../../shared/components/order-status-badge/order-status-badge';
import { PageHeader } from '../../../shared/components/page-header/page-header';

/** Shown right after checkout, and later from the order list. */
@Component({
  selector: 'app-order-detail',
  imports: [
    CustomerDetails,
    DatePipe,
    EmptyState,
    OrderItems,
    OrderStatusBadge,
    PageHeader,
    RouterLink,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (order(); as order) {
      <a class="d-inline-block fw-semibold mb-3" routerLink="/shop/orders">
        <i class="bi bi-arrow-left me-2" aria-hidden="true"></i>Your orders
      </a>
      <app-page-header
        [heading]="'Order ' + order.id"
        [summary]="'Placed ' + (order.placedAt | date: 'medium')"
      >
        <app-order-status-badge class="fs-5" [status]="order.status" />
      </app-page-header>
      <p class="alert alert-warning mb-4">
        <strong>This is a demo order.</strong> Nothing will be charged or delivered. It is saved
        only in this browser, and you can change its status in the
        <a class="alert-link" [routerLink]="['/admin/orders', order.id]">admin dashboard</a>.
      </p>
      <div class="row g-4 g-lg-5">
        <section class="col-lg-8" aria-labelledby="items-title">
          <h2 id="items-title" class="h4">Items</h2>
          <app-order-items [order]="order" productPath="/shop/product" />
        </section>
        <section class="col-lg-4" aria-labelledby="customer-title">
          <div class="card bg-light border-0 p-4">
            <h2 id="customer-title" class="h4 mb-3">Delivery</h2>
            <app-customer-details [customer]="order.customer" />
          </div>
        </section>
      </div>
    } @else {
      <app-empty-state
        icon="bi-receipt"
        title="Order not found"
        message="Demo orders are saved only in the browser they were placed in."
      >
        <a class="btn btn-primary" routerLink="/shop/orders">See your orders</a>
      </app-empty-state>
    }
  `,
})
export class OrderDetail {
  private readonly store = inject(OrdersStore);

  /** Bound from the route. */
  readonly id = input.required<string>();

  protected readonly order = computed(() =>
    this.store.orders().find((order) => order.id === this.id()),
  );
}
