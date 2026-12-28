import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { ConfirmService } from '@core/feedback/confirm.service';
import { ToastService } from '@core/feedback/toast.service';
import { DayPipe } from '@core/i18n/format.pipes';
import { AdminOrder, AdminOrdersStore } from '@domain/orders/admin-orders.store';
import { OrderStatus } from '@domain/orders/order.model';
import { CustomerDetails } from '@shared/orders/customer-details/customer-details';
import { OrderItems } from '@shared/orders/order-items/order-items';
import { OrderStatusBadge } from '@shared/orders/order-status-badge/order-status-badge';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Skeleton } from '@shared/ui/skeleton/skeleton';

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
    PageHeader,
    RouterLink,
    Skeleton,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-order-detail.html',
})
export class AdminOrderDetail {
  protected readonly store = inject(AdminOrdersStore);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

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
    this.toasts.show(
      this.transloco.translate('admin.orders.statusChanged', {
        id: order.id,
        status: this.transloco.translate(`orders.status.${status}`),
      }),
    );
  }

  protected async cancel(order: AdminOrder): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: this.transloco.translate('admin.orders.cancelTitle'),
      message: this.transloco.translate('admin.orders.cancelBody', { id: order.id }),
      confirmLabel: this.transloco.translate('admin.orders.cancel'),
      destructive: true,
    });
    if (confirmed) this.setStatus(order, 'cancelled');
  }
}
