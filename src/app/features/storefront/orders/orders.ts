import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { DayPipe, MoneyPipe } from '@core/i18n/format.pipes';
import { OrdersStore } from '@domain/orders/orders.store';
import { Reveal } from '@shared/motion/reveal';
import { OrderStatusBadge } from '@shared/orders/order-status-badge/order-status-badge';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { PageHeader } from '@shared/ui/page-header/page-header';

@Component({
  selector: 'app-orders',
  imports: [
    DayPipe,
    EmptyState,
    MoneyPipe,
    OrderStatusBadge,
    PageHeader,
    Reveal,
    RouterLink,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './orders.html',
})
export class Orders {
  protected readonly store = inject(OrdersStore);
}
