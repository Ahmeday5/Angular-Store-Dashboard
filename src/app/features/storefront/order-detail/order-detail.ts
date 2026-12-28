import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { DayPipe } from '@core/i18n/format.pipes';
import { OrdersStore } from '@domain/orders/orders.store';
import { CustomerDetails } from '@shared/orders/customer-details/customer-details';
import { OrderItems } from '@shared/orders/order-items/order-items';
import { OrderStatusBadge } from '@shared/orders/order-status-badge/order-status-badge';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { PageHeader } from '@shared/ui/page-header/page-header';

/** Shown right after checkout, and later from the order list. */
@Component({
  selector: 'app-order-detail',
  imports: [
    CustomerDetails,
    DayPipe,
    EmptyState,
    OrderItems,
    OrderStatusBadge,
    PageHeader,
    RouterLink,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './order-detail.html',
  styleUrl: './order-detail.scss',
})
export class OrderDetail {
  private readonly store = inject(OrdersStore);

  /** Bound from the route. */
  readonly id = input.required<string>();

  protected readonly order = computed(() =>
    this.store.orders().find((order) => order.id === this.id()),
  );

  /** Set by the checkout page. */
  protected readonly justPlaced =
    inject(Router).currentNavigation()?.extras.state?.['justPlaced'] === true;
  /** Angles of the sparks around the tick, in degrees. */
  protected readonly sparks = [0, 45, 90, 135, 180, 225, 270, 315];
}
