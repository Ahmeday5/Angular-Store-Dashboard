import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OrdersStore } from '@domain/orders/orders.store';
import { CustomerDetails } from '@shared/orders/customer-details/customer-details';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { OrderItems } from '@shared/orders/order-items/order-items';
import { OrderStatusBadge } from '@shared/orders/order-status-badge/order-status-badge';
import { PageHeader } from '@shared/ui/page-header/page-header';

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
  templateUrl: './order-detail.html',
})
export class OrderDetail {
  private readonly store = inject(OrdersStore);

  /** Bound from the route. */
  readonly id = input.required<string>();

  protected readonly order = computed(() =>
    this.store.orders().find((order) => order.id === this.id()),
  );
}
