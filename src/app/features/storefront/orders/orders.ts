import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OrdersStore } from '../../../core/state/orders.store';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { OrderStatusBadge } from '../../../shared/components/order-status-badge/order-status-badge';
import { PageHeader } from '../../../shared/components/page-header/page-header';

@Component({
  selector: 'app-orders',
  imports: [CurrencyPipe, DatePipe, EmptyState, OrderStatusBadge, PageHeader, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      heading="Your orders"
      summary="Demo orders saved in this browser. They will not appear on other devices, and clearing the site data removes them."
    />
    @if (store.orders().length > 0) {
      <ul class="list-unstyled border-top mb-0">
        @for (order of store.orders(); track order.id) {
          <li class="border-bottom d-flex flex-wrap align-items-center gap-3 py-4">
            <div class="me-auto">
              <h2 class="h5 mb-1">
                <a class="text-reset" [routerLink]="['/shop/orders', order.id]">{{ order.id }}</a>
              </h2>
              <p class="small text-secondary mb-0">{{ order.placedAt | date: 'medium' }}</p>
            </div>
            <app-order-status-badge [status]="order.status" />
            <span class="fw-semibold tabular">{{ order.total | currency }}</span>
          </li>
        }
      </ul>
    } @else {
      <app-empty-state
        icon="bi-receipt"
        title="No orders yet"
        message="Place a demo order and it will show up here."
      >
        <a class="btn btn-primary" routerLink="/shop/products">Browse products</a>
      </app-empty-state>
    }
  `,
})
export class Orders {
  protected readonly store = inject(OrdersStore);
}
