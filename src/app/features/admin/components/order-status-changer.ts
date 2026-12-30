import { inject, Injectable } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { ConfirmService } from '@core/feedback/confirm.service';
import { ToastService } from '@core/feedback/toast.service';
import { messageKeyOf } from '@core/http/api-error';
import { Formatter } from '@core/i18n/formatter';
import { AdminOrdersService } from '@domain/orders/admin-orders.service';
import { OrderStatus } from '@domain/orders/order.model';

/** Moves orders to a new status, and tells the visitor how it went. */
@Injectable({ providedIn: 'root' })
export class OrderStatusChanger {
  private readonly orders = inject(AdminOrdersService);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(ToastService);
  private readonly transloco = inject(TranslocoService);
  private readonly format = inject(Formatter);

  /** Asks first when cancelling. Resolves with whether any order moved. */
  async change(ids: readonly string[], status: OrderStatus): Promise<boolean> {
    if (status === 'cancelled' && !(await this.confirmCancelling(ids))) return false;
    try {
      const moved = await firstValueFrom(this.orders.setStatus(ids, status));
      this.report(ids, moved, status);
      return moved.length > 0;
    } catch (error) {
      this.toasts.show(this.transloco.translate(messageKeyOf(error)), 'danger');
      return false;
    }
  }

  private confirmCancelling(ids: readonly string[]): Promise<boolean> {
    const many = ids.length > 1;
    return this.confirm.ask({
      title: this.transloco.translate(
        many ? 'admin.orders.cancelManyTitle' : 'admin.orders.cancelTitle',
      ),
      message: this.transloco.translate('admin.orders.cancelBody', {
        id: many ? this.format.plural('count.orders', ids.length) : ids[0],
      }),
      confirmLabel: this.transloco.translate(
        many ? 'admin.orders.cancelMany' : 'admin.orders.cancel',
      ),
      destructive: true,
    });
  }

  private report(ids: readonly string[], moved: readonly string[], status: OrderStatus): void {
    if (moved.length === 0) {
      this.toasts.show(this.transloco.translate('errors.statusNotAllowed'), 'danger');
      return;
    }
    const id = ids.length === 1 ? ids[0] : this.format.plural('count.orders', moved.length);
    this.toasts.show(
      this.transloco.translate('admin.orders.statusChanged', {
        id,
        status: this.transloco.translate(`orders.status.${status}`),
      }),
    );
    const skipped = ids.length - moved.length;
    if (skipped > 0) {
      const count = this.format.plural('count.orders', skipped);
      this.toasts.show(this.transloco.translate('admin.orders.skipped', { count }), 'info');
    }
  }
}
