import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { loadable } from '@core/http/loadable';
import { LOCAL_PRICES } from '@core/i18n/currency.store';
import { DayPipe, MoneyPipe } from '@core/i18n/format.pipes';
import { OrdersService } from '@domain/orders/orders.service';
import { Reveal } from '@shared/motion/reveal';
import { OrderStatusBadge } from '@shared/orders/order-status-badge/order-status-badge';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Skeleton } from '@shared/ui/skeleton/skeleton';

@Component({
  selector: 'app-orders',
  imports: [
    DayPipe,
    EmptyState,
    ErrorState,
    MoneyPipe,
    OrderStatusBadge,
    PageHeader,
    Reveal,
    RouterLink,
    Skeleton,
    TranslocoPipe,
  ],
  // What was charged, whatever currency the visitor shops in.
  providers: [{ provide: LOCAL_PRICES, useValue: false }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './orders.html',
})
export class Orders {
  private readonly service = inject(OrdersService);

  protected readonly orders = loadable(this.service.version, () => this.service.list(), {
    keepPrevious: true,
  });
}
