import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { loadable } from '@core/http/loadable';
import { DayPipe, MoneyPipe, NumberPipe } from '@core/i18n/format.pipes';
import { CustomerSummary } from '@domain/customers/customers.service';
import { AdminOrdersService } from '@domain/orders/admin-orders.service';
import { OrderStatusBadge } from '@shared/orders/order-status-badge/order-status-badge';
import { Drawer } from '@shared/ui/drawer/drawer';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { Skeleton } from '@shared/ui/skeleton/skeleton';

const LISTED = 10;

/** One customer with their latest orders. Remove it when `closed` fires. */
@Component({
  selector: 'app-customer-panel',
  imports: [
    DayPipe,
    Drawer,
    ErrorState,
    MoneyPipe,
    NumberPipe,
    OrderStatusBadge,
    RouterLink,
    Skeleton,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './customer-panel.html',
})
export class CustomerPanel {
  private readonly orders = inject(AdminOrdersService);

  readonly customer = input.required<CustomerSummary>();
  readonly closed = output<void>();

  protected readonly listed = LISTED;
  protected readonly latest = loadable(this.customer, ({ email }) =>
    this.orders.list({ customer: email, page: 1, pageSize: LISTED }),
  );
}
