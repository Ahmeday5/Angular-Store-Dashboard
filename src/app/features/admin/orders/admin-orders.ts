import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { DayPipe, MoneyPipe } from '@core/i18n/format.pipes';
import { AdminOrdersStore } from '@domain/orders/admin-orders.store';
import { isOrderStatus, ORDER_STATUSES } from '@domain/orders/order.model';
import { OrderStatusBadge } from '@shared/orders/order-status-badge/order-status-badge';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { parsePage, parsePageSize } from '@shared/ui/pagination/page-params';
import { Pagination } from '@shared/ui/pagination/pagination';
import { Skeleton } from '@shared/ui/skeleton/skeleton';

const PAGE_SIZES = [10, 25, 50];

/** Search, status and page live in the URL, as they do for products. */
@Component({
  selector: 'app-admin-orders',
  imports: [
    DayPipe,
    EmptyState,
    ErrorState,
    MoneyPipe,
    OrderStatusBadge,
    PageHeader,
    Pagination,
    RouterLink,
    Skeleton,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-orders.html',
})
export class AdminOrders {
  protected readonly store = inject(AdminOrdersStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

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

  private readonly matches = computed(() => {
    const state = this.store.state();
    if (state.status !== 'ready') return [];
    const term = (this.q() ?? '').trim().toLowerCase();
    const status = this.activeStatus();
    return state.data.filter(
      ({ id, customer, status: current }) =>
        (!status || current === status) &&
        [id, customer.name, customer.email].some((text) => text.toLowerCase().includes(term)),
    );
  });

  protected readonly total = computed(() => this.matches().length);
  /** Kept in range, since a status change can shorten a filtered list. */
  protected readonly currentPage = computed(() => {
    const last = Math.max(1, Math.ceil(this.total() / this.pageSize()));
    return Math.min(parsePage(this.page()), last);
  });
  protected readonly rows = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.matches().slice(start, start + this.pageSize());
  });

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
