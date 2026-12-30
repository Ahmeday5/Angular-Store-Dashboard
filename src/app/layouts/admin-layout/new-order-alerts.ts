import { inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoService } from '@jsverse/transloco';
import { ToastService } from '@core/feedback/toast.service';
import { Formatter } from '@core/i18n/formatter';
import { DataChanges } from '@core/sync/data-changes';
import { PlacedOrder } from '@domain/orders/orders.service';

/**
 * Announces orders placed in another tab while the admin area is open. Provided by the admin
 * layout, so it stops when that closes.
 */
@Injectable()
export class NewOrderAlerts {
  constructor() {
    const toasts = inject(ToastService);
    const transloco = inject(TranslocoService);
    const format = inject(Formatter);

    inject(DataChanges)
      .fromOtherTabs('orders')
      .pipe(takeUntilDestroyed())
      .subscribe((detail) => {
        // Other changes to orders carry no details.
        if (!detail) return;
        const { id, total } = detail as PlacedOrder;
        toasts.show(
          transloco.translate('admin.alerts.newOrder', { id, total: format.money(total) }),
          'info',
          {
            label: transloco.translate('admin.alerts.viewOrder'),
            path: `/admin/orders/${id}`,
          },
        );
      });
  }
}
