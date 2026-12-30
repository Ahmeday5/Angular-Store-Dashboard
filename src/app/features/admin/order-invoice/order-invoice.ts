import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { loadable } from '@core/http/loadable';
import { AdminOrdersService } from '@domain/orders/admin-orders.service';
import { Invoice } from '@shared/orders/invoice/invoice';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { Skeleton } from '@shared/ui/skeleton/skeleton';

/** Has no header or footer, so what is printed is only the invoice. */
@Component({
  selector: 'app-admin-order-invoice',
  imports: [ErrorState, Invoice, RouterLink, Skeleton, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './order-invoice.html',
})
export class AdminOrderInvoice {
  private readonly orders = inject(AdminOrdersService);

  /** Bound from the route. */
  readonly id = input.required<string>();

  protected readonly order = loadable(this.id, (id) => this.orders.get(id));
}
