import { effect, inject, Injectable, untracked } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { ToastService } from '@core/feedback/toast.service';
import { Formatter } from '@core/i18n/formatter';
import { OrdersStore } from '@domain/orders/orders.store';

/**
 * Announces orders placed while the admin area is open, including from another tab: the orders
 * list follows localStorage. Provided by the admin layout, so it stops when that closes.
 */
@Injectable()
export class NewOrderAlerts {
  constructor() {
    const { orders } = inject(OrdersStore);
    const toasts = inject(ToastService);
    const transloco = inject(TranslocoService);
    const format = inject(Formatter);
    const seen = new Set(untracked(orders).map((order) => order.id));

    effect(() => {
      const fresh = orders().filter((order) => !seen.has(order.id));
      untracked(() => {
        for (const { id, total } of fresh) {
          seen.add(id);
          toasts.show(
            transloco.translate('admin.alerts.newOrder', { id, total: format.money(total) }),
            'info',
            {
              label: transloco.translate('admin.alerts.viewOrder'),
              path: `/admin/orders/${id}`,
            },
          );
        }
      });
    });
  }
}
