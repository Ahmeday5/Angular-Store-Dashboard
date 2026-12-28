import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OrdersStore } from '@domain/orders/orders.store';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { OrderStatusBadge } from '@shared/orders/order-status-badge/order-status-badge';
import { PageHeader } from '@shared/ui/page-header/page-header';

@Component({
  selector: 'app-orders',
  imports: [CurrencyPipe, DatePipe, EmptyState, OrderStatusBadge, PageHeader, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './orders.html',
})
export class Orders {
  protected readonly store = inject(OrdersStore);
}
