import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { loadable } from '@core/http/loadable';
import { DayPipe } from '@core/i18n/format.pipes';
import { AuthStore } from '@domain/auth/auth.store';
import { AdminOrdersService } from '@domain/orders/admin-orders.service';
import { OrderStatus } from '@domain/orders/order.model';
import { CustomerDetails } from '@shared/orders/customer-details/customer-details';
import { OrderItems } from '@shared/orders/order-items/order-items';
import { OrderTimeline } from '@shared/orders/order-timeline/order-timeline';
import { OrderStatusBadge } from '@shared/orders/order-status-badge/order-status-badge';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { OrderStatusChanger } from '../components/order-status-changer';

/** The next step for each status, with the translation key of its button. Delivered and cancelled orders are final. */
const NEXT_STEP: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  pending: { status: 'shipped', label: 'admin.orders.ship' },
  shipped: { status: 'delivered', label: 'admin.orders.deliver' },
};

@Component({
  selector: 'app-admin-order-detail',
  imports: [
    CustomerDetails,
    DayPipe,
    EmptyState,
    ErrorState,
    OrderItems,
    OrderStatusBadge,
    OrderTimeline,
    PageHeader,
    RouterLink,
    Skeleton,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-order-detail.html',
})
export class AdminOrderDetail {
  private readonly orders = inject(AdminOrdersService);
  protected readonly auth = inject(AuthStore);
  protected readonly changer = inject(OrderStatusChanger);

  /** Bound from the route. */
  readonly id = input.required<string>();

  protected readonly order = loadable(
    computed(() => ({ id: this.id(), version: this.orders.version() })),
    ({ id }) => this.orders.get(id),
    { keepPrevious: true },
  );
  protected readonly nextStep = NEXT_STEP;
}
