import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import {
  isOrderStatus,
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
} from '../../../core/models/order.model';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { ErrorState } from '../../../shared/components/error-state/error-state';
import { OrderStatusBadge } from '../../../shared/components/order-status-badge/order-status-badge';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { Pagination } from '../../../shared/components/pagination/pagination';
import { Skeleton } from '../../../shared/components/skeleton/skeleton';
import { AdminOrdersStore } from './admin-orders.store';

const PAGE_SIZE = 10;

/** Search, status and page live in the URL, as they do for products. */
@Component({
  selector: 'app-admin-orders',
  imports: [
    CurrencyPipe,
    DatePipe,
    EmptyState,
    ErrorState,
    OrderStatusBadge,
    PageHeader,
    Pagination,
    RouterLink,
    Skeleton,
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

  protected readonly pageSize = PAGE_SIZE;
  protected readonly statuses = ORDER_STATUSES.map((value) => ({
    value,
    label: ORDER_STATUS_LABELS[value],
  }));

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
    const last = Math.max(1, Math.ceil(this.total() / PAGE_SIZE));
    return Math.min(Math.max(1, Math.floor(Number(this.page())) || 1), last);
  });
  protected readonly rows = computed(() =>
    this.matches().slice((this.currentPage() - 1) * PAGE_SIZE, this.currentPage() * PAGE_SIZE),
  );

  /** Any change other than paging goes back to the first page. */
  protected updateFilters(changes: Params, replaceUrl = false): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: null, ...changes },
      queryParamsHandling: 'merge',
      replaceUrl,
    });
  }

  protected goToPage(page: number): void {
    this.updateFilters({ page: page > 1 ? page : null });
  }

  protected clearFilters(): void {
    this.updateFilters({ q: null, status: null });
  }
}
