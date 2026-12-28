import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ORDER_STATUS_LABELS, OrderStatus } from '../../../core/models/order.model';

const STYLES: Record<OrderStatus, { icon: string; tone: string }> = {
  pending: { icon: 'bi-clock-fill', tone: 'bg-warning-subtle text-warning-emphasis' },
  shipped: { icon: 'bi-truck', tone: 'bg-info-subtle text-info-emphasis' },
  delivered: { icon: 'bi-check-circle-fill', tone: 'bg-success-subtle text-success-emphasis' },
  cancelled: { icon: 'bi-x-circle-fill', tone: 'bg-danger-subtle text-danger-emphasis' },
};

@Component({
  selector: 'app-order-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="badge {{ style().tone }}">
      <i class="bi {{ style().icon }} me-1" aria-hidden="true"></i>{{ label() }}
    </span>
  `,
})
export class OrderStatusBadge {
  readonly status = input.required<OrderStatus>();

  protected readonly style = computed(() => STYLES[this.status()]);
  protected readonly label = computed(() => ORDER_STATUS_LABELS[this.status()]);
}
