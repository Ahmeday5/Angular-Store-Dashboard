import { CdkDrag, CdkDragDrop, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { CdkScrollable } from '@angular/cdk/scrolling';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { forkJoin, map } from 'rxjs';
import { loadable } from '@core/http/loadable';
import { DayPipe, MoneyPipe, NumberPipe, PluralPipe } from '@core/i18n/format.pipes';
import { AuthStore } from '@domain/auth/auth.store';
import { AdminOrdersService } from '@domain/orders/admin-orders.service';
import { AdminOrder, NEXT_STATUSES, ORDER_STATUSES, OrderStatus } from '@domain/orders/order.model';
import { OrderStatusBadge } from '@shared/orders/order-status-badge/order-status-badge';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { OrderStatusChanger } from '../components/order-status-changer';
import { OrderViews } from '../components/order-views/order-views';

/** The newest orders of each status. The table has the rest. */
const PER_COLUMN = 20;

interface Column {
  status: OrderStatus;
  orders: readonly AdminOrder[];
  total: number;
}

/** Orders in columns by status. Dragging one to the next column changes its status. */
@Component({
  selector: 'app-order-board',
  imports: [
    CdkDrag,
    CdkDropList,
    CdkDropListGroup,
    CdkScrollable,
    DayPipe,
    ErrorState,
    MoneyPipe,
    NumberPipe,
    OrderStatusBadge,
    OrderViews,
    PageHeader,
    PluralPipe,
    RouterLink,
    Skeleton,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './order-board.html',
  styleUrl: './order-board.scss',
})
export class OrderBoard {
  private readonly orders = inject(AdminOrdersService);
  private readonly auth = inject(AuthStore);
  private readonly changer = inject(OrderStatusChanger);

  protected readonly board = loadable(
    this.orders.version,
    () =>
      forkJoin(
        ORDER_STATUSES.map((status) =>
          this.orders
            .list({ status, page: 1, pageSize: PER_COLUMN })
            .pipe(map(({ orders, total }): Column => ({ status, orders, total }))),
        ),
      ),
    { keepPrevious: true },
  );
  private readonly loaded = computed(() => {
    const state = this.board.state();
    return state.status === 'ready' ? state.data : [];
  });
  /** What is on screen: a dropped card moves before the server has answered. */
  protected readonly columns = linkedSignal<readonly Column[]>(() => this.loaded());
  protected readonly busy = signal(false);

  /** On touch screens a short press starts the drag, so the page can still be scrolled. */
  protected readonly dragDelay = { touch: 250, mouse: 0 };
  protected readonly nextLabels: Partial<Record<OrderStatus, string>> = {
    shipped: 'admin.orders.ship',
    delivered: 'admin.orders.deliver',
  };

  protected readonly canEnter = (
    { data: order }: CdkDrag<AdminOrder>,
    { data: status }: CdkDropList<OrderStatus>,
  ): boolean => this.moves(order).includes(status);

  protected moves({ status }: AdminOrder): readonly OrderStatus[] {
    return NEXT_STATUSES[status].filter((next) => next !== 'cancelled' || this.auth.isAdmin());
  }

  protected drop({
    item,
    container,
    previousContainer,
    isPointerOverContainer,
  }: CdkDragDrop<OrderStatus, OrderStatus, AdminOrder>): void {
    // Let go anywhere else, the card still belongs to the last column it passed over.
    if (container === previousContainer || !isPointerOverContainer) return;
    void this.move(item.data, container.data);
  }

  protected async move(order: AdminOrder, status: OrderStatus): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    const before = this.columns();
    this.columns.set(before.map((column) => withMoved(column, order, status)));
    if (!(await this.changer.change([order.id], status))) this.columns.set(before);
    this.busy.set(false);
  }
}

function withMoved(column: Column, order: AdminOrder, status: OrderStatus): Column {
  if (column.status === status) {
    return {
      ...column,
      orders: [{ ...order, status }, ...column.orders],
      total: column.total + 1,
    };
  }
  const orders = column.orders.filter(({ id }) => id !== order.id);
  return { ...column, orders, total: column.total - (column.orders.length - orders.length) };
}
