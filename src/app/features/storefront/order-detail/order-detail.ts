import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Observable } from 'rxjs';
import { ConfirmService } from '@core/feedback/confirm.service';
import { ToastService } from '@core/feedback/toast.service';
import { messageKeyOf } from '@core/http/api-error';
import { loadable } from '@core/http/loadable';
import { LOCAL_PRICES } from '@core/i18n/currency.store';
import { DayPipe } from '@core/i18n/format.pipes';
import { CartStore } from '@domain/cart/cart.store';
import { Order } from '@domain/orders/order.model';
import { OrdersService } from '@domain/orders/orders.service';
import { CartDrawerStore } from '@shared/cart/cart-drawer.store';
import { CustomerDetails } from '@shared/orders/customer-details/customer-details';
import { OrderItems } from '@shared/orders/order-items/order-items';
import { OrderStatusBadge } from '@shared/orders/order-status-badge/order-status-badge';
import { OrderTimeline } from '@shared/orders/order-timeline/order-timeline';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Skeleton } from '@shared/ui/skeleton/skeleton';

/** Shown right after checkout, and later from the order list. */
@Component({
  selector: 'app-order-detail',
  imports: [
    CustomerDetails,
    DayPipe,
    EmptyState,
    ErrorState,
    OrderItems,
    OrderStatusBadge,
    OrderTimeline,
    PageHeader,
    RouterLink,
    Skeleton,
    TranslocoPipe,
  ],
  // What was charged, whatever currency the visitor shops in.
  providers: [{ provide: LOCAL_PRICES, useValue: false }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './order-detail.html',
  styleUrl: './order-detail.scss',
})
export class OrderDetail {
  private readonly orders = inject(OrdersService);
  private readonly cart = inject(CartStore);
  private readonly drawer = inject(CartDrawerStore);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  /** Bound from the route. */
  readonly id = input.required<string>();

  /** Loads again when the order is changed here or in the admin area. */
  protected readonly loaded = loadable(
    computed(() => ({ id: this.id(), version: this.orders.version() })),
    ({ id }) => this.orders.get(id),
    { keepPrevious: true },
  );
  protected readonly busy = signal(false);

  /** Set by the checkout page. */
  protected readonly justPlaced =
    inject(Router).currentNavigation()?.extras.state?.['justPlaced'] === true;
  /** Angles of the sparks around the tick, in degrees. */
  protected readonly sparks = [0, 45, 90, 135, 180, 225, 270, 315];

  protected async cancel({ id, paymentStatus }: Order): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: this.transloco.translate('admin.orders.cancelTitle'),
      message: this.transloco.translate(
        paymentStatus === 'paid' ? 'orders.cancelPaidBody' : 'orders.cancelBody',
      ),
      confirmLabel: this.transloco.translate('admin.orders.cancel'),
      destructive: true,
    });
    if (confirmed) {
      this.run(this.orders.cancel(id), () => this.tell('orders.cancelled'));
    }
  }

  protected reorder({ id }: Order): void {
    this.run(this.orders.reorder(id), () => {
      this.cart.reload();
      this.drawer.open();
    });
  }

  protected pay({ id }: Order): void {
    this.run(this.orders.pay(id, 'approve'), () => this.tell('orders.paid'));
  }

  private run(request: Observable<unknown>, done: () => void): void {
    this.busy.set(true);
    request.subscribe({
      next: () => {
        this.busy.set(false);
        done();
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.toasts.show(this.transloco.translate(messageKeyOf(error)), 'danger');
        this.loaded.reload();
      },
    });
  }

  private tell(key: string): void {
    this.toasts.show(this.transloco.translate(key));
  }
}
