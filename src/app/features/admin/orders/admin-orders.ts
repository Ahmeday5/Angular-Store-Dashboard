import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { map, Observable } from 'rxjs';
import { toDateText } from '@core/dates/date-text';
import { CsvRow } from '@core/files/csv';
import { loadable } from '@core/http/loadable';
import { DayPipe, MoneyPipe, PluralPipe } from '@core/i18n/format.pipes';
import { AuthStore } from '@domain/auth/auth.store';
import { AdminOrdersService } from '@domain/orders/admin-orders.service';
import { isOrderStatus, ORDER_STATUSES, OrderStatus } from '@domain/orders/order.model';
import { OrderStatusBadge } from '@shared/orders/order-status-badge/order-status-badge';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { ExportButton } from '@shared/ui/export-button/export-button';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { parsePage, parsePageSize } from '@shared/ui/pagination/page-params';
import { Pagination } from '@shared/ui/pagination/pagination';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { OrderStatusChanger } from '../components/order-status-changer';
import { OrderViews } from '../components/order-views/order-views';

const PAGE_SIZES = [10, 25, 50];

/** What can be done to several orders at once. Labels are translation keys. */
const BULK_ACTIONS: readonly { status: OrderStatus; label: string; adminOnly?: boolean }[] = [
  { status: 'shipped', label: 'admin.orders.ship' },
  { status: 'delivered', label: 'admin.orders.deliver' },
  { status: 'cancelled', label: 'admin.orders.cancelMany', adminOnly: true },
];

/** Search, status and page live in the URL, as they do for products. */
@Component({
  selector: 'app-admin-orders',
  imports: [
    DayPipe,
    EmptyState,
    ErrorState,
    ExportButton,
    MoneyPipe,
    OrderStatusBadge,
    OrderViews,
    PageHeader,
    Pagination,
    PluralPipe,
    RouterLink,
    Skeleton,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-orders.html',
})
export class AdminOrders {
  private readonly orders = inject(AdminOrdersService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthStore);
  private readonly changer = inject(OrderStatusChanger);
  private readonly transloco = inject(TranslocoService);

  // Bound from query parameters.
  readonly q = input<string>();
  readonly status = input<string>();
  readonly page = input<string>();
  readonly size = input<string>();

  protected readonly pageSizes = PAGE_SIZES;
  protected readonly pageSize = computed(() => parsePageSize(this.size(), PAGE_SIZES));
  protected readonly statuses = ORDER_STATUSES;

  protected readonly activeStatus = computed(() => {
    const status = this.status();
    return isOrderStatus(status) ? status : null;
  });
  protected readonly hasFilters = computed(() => !!this.q()?.trim() || !!this.activeStatus());

  protected readonly currentPage = computed(() => parsePage(this.page()));

  private readonly filters = computed(() => ({
    search: this.q()?.trim(),
    status: this.activeStatus(),
  }));
  protected readonly results = loadable(
    computed(() => ({
      ...this.filters(),
      page: this.currentPage(),
      pageSize: this.pageSize(),
      version: this.orders.version(),
    })),
    (query) => this.orders.list(query),
    { keepPrevious: true },
  );

  private readonly visibleIds = computed(() => {
    const state = this.results.state();
    return state.status === 'ready' ? state.data.orders.map(({ id }) => id) : [];
  });
  /** Ticked rows. Only rows on screen can be, so nothing changes out of sight. */
  protected readonly selected = linkedSignal<readonly string[], ReadonlySet<string>>({
    source: this.visibleIds,
    computation: (ids, previous) => new Set(ids.filter((id) => previous?.value.has(id))),
  });
  protected readonly allSelected = computed(
    () => this.selected().size > 0 && this.selected().size === this.visibleIds().length,
  );
  protected readonly bulkActions = computed(() =>
    BULK_ACTIONS.filter(({ adminOnly }) => this.auth.isAdmin() || !adminOnly),
  );
  protected readonly changing = signal(false);

  /** Every order that matches the filters, on all pages. */
  protected readonly csv = (): Observable<CsvRow[]> =>
    this.orders
      .listAll(this.filters())
      .pipe(
        map((orders) => [
          [
            'admin.orders.order',
            'admin.orders.date',
            'admin.orders.customer',
            'checkout.fields.email',
            'checkout.fields.phone',
            'checkout.fields.city',
            'admin.orders.status',
            'orders.payment',
            'orders.items',
            'admin.orders.totalUsd',
          ].map((key) => this.transloco.translate(key)),
          ...orders.map((order) => [
            order.id,
            toDateText(new Date(order.placedAt)),
            order.customer.name,
            order.customer.email,
            order.customer.phone,
            order.customer.city,
            this.transloco.translate(`orders.status.${order.status}`),
            this.transloco.translate(`orders.paymentStatuses.${order.paymentStatus}`),
            order.lines.reduce((sum, { quantity }) => sum + quantity, 0),
            order.total,
          ]),
        ]),
      );

  constructor() {
    // A page past the end, from an old link or after a status change, becomes the last one.
    effect(() => {
      const state = this.results.state();
      if (state.status !== 'ready' || state.refreshing) return;
      const last = Math.max(1, Math.ceil(state.data.total / this.pageSize()));
      if (this.currentPage() > last) this.updateFilters({ page: last }, true);
    });
  }

  protected toggle(id: string): void {
    this.selected.update((ids) => {
      const next = new Set(ids);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  protected toggleAll(): void {
    this.selected.set(new Set(this.allSelected() ? [] : this.visibleIds()));
  }

  protected async changeSelected(status: OrderStatus): Promise<void> {
    this.changing.set(true);
    if (await this.changer.change([...this.selected()], status)) this.selected.set(new Set());
    this.changing.set(false);
  }

  /** Any change other than paging goes back to the first page. */
  protected updateFilters(changes: Params, replaceUrl = false): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: null, ...changes },
      queryParamsHandling: 'merge',
      replaceUrl,
    });
  }

  protected clearFilters(): void {
    this.updateFilters({ q: null, status: null });
  }
}
