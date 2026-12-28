import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ORDER_STATUS_LABELS, OrderStatus } from '../../../core/models/order.model';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { CustomerDetails } from '../../../shared/components/customer-details/customer-details';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { ErrorState } from '../../../shared/components/error-state/error-state';
import { OrderItems } from '../../../shared/components/order-items/order-items';
import { OrderStatusBadge } from '../../../shared/components/order-status-badge/order-status-badge';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { Skeleton } from '../../../shared/components/skeleton/skeleton';
import { AdminOrder, AdminOrdersStore } from '../orders/admin-orders.store';

/** The next step for each status. Delivered and cancelled orders are final. */
const NEXT_STEP: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  pending: { status: 'shipped', label: 'Mark as shipped' },
  shipped: { status: 'delivered', label: 'Mark as delivered' },
};

@Component({
  selector: 'app-admin-order-detail',
  imports: [
    CustomerDetails,
    DatePipe,
    EmptyState,
    ErrorState,
    OrderItems,
    OrderStatusBadge,
    PageHeader,
    RouterLink,
    Skeleton,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-order-detail.html',
})
export class AdminOrderDetail {
  protected readonly store = inject(AdminOrdersStore);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(ToastService);

  /** Bound from the route. */
  readonly id = input.required<string>();

  protected readonly order = computed(() => {
    const state = this.store.state();
    return state.status === 'ready'
      ? state.data.find((order) => order.id === this.id())
      : undefined;
  });
  protected readonly nextStep = computed(() => {
    const order = this.order();
    return order && NEXT_STEP[order.status];
  });

  protected setStatus(order: AdminOrder, status: OrderStatus): void {
    this.store.setStatus(order, status);
    this.toasts.show(`${order.id} is now ${ORDER_STATUS_LABELS[status].toLowerCase()}`);
  }

  protected async cancel(order: AdminOrder): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Cancel this order?',
      message: `${order.id} will be marked as cancelled. This cannot be undone.`,
      confirmLabel: 'Cancel order',
      destructive: true,
    });
    if (confirmed) this.setStatus(order, 'cancelled');
  }
}
