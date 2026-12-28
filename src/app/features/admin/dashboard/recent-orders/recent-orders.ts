import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { DayPipe, MoneyPipe } from '@core/i18n/format.pipes';
import { Order } from '@domain/orders/order.model';
import { OrderStatusBadge } from '@shared/orders/order-status-badge/order-status-badge';

@Component({
  selector: 'app-recent-orders',
  imports: [DayPipe, MoneyPipe, OrderStatusBadge, RouterLink, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'card h-100' },
  templateUrl: './recent-orders.html',
  styleUrl: './recent-orders.scss',
})
export class RecentOrders {
  /** Newest first. */
  readonly orders = input.required<readonly Order[]>();
}
