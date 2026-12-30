import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { map, Observable } from 'rxjs';
import { toDateText } from '@core/dates/date-text';
import { CsvRow } from '@core/files/csv';
import { loadable } from '@core/http/loadable';
import { DayPipe, MoneyPipe, NumberPipe } from '@core/i18n/format.pipes';
import { DataChanges } from '@core/sync/data-changes';
import {
  CUSTOMER_SORTS,
  CustomerFilters,
  CustomersService,
  CustomerSummary,
} from '@domain/customers/customers.service';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { ExportButton } from '@shared/ui/export-button/export-button';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { parsePage, parsePageSize } from '@shared/ui/pagination/page-params';
import { Pagination } from '@shared/ui/pagination/pagination';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { CustomerPanel } from './customer-panel/customer-panel';

const PAGE_SIZES = [10, 25, 50];

/** Search, order and page live in the URL, as they do for orders. */
@Component({
  selector: 'app-customers',
  imports: [
    CustomerPanel,
    DayPipe,
    EmptyState,
    ErrorState,
    ExportButton,
    MoneyPipe,
    NumberPipe,
    PageHeader,
    Pagination,
    Skeleton,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './customers.html',
})
export class Customers {
  private readonly customers = inject(CustomersService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);

  // Bound from query parameters.
  readonly q = input<string>();
  readonly sort = input<string>();
  readonly page = input<string>();
  readonly size = input<string>();

  protected readonly pageSizes = PAGE_SIZES;
  protected readonly pageSize = computed(() => parsePageSize(this.size(), PAGE_SIZES));
  protected readonly currentPage = computed(() => parsePage(this.page()));
  protected readonly sorts = CUSTOMER_SORTS;

  protected readonly filters = computed<CustomerFilters>(() => ({
    search: this.q()?.trim() || undefined,
    sort: CUSTOMER_SORTS.find((sort) => sort === this.sort()) ?? CUSTOMER_SORTS[0],
  }));

  private readonly orders = inject(DataChanges).version('orders');
  protected readonly results = loadable(
    computed(() => ({
      ...this.filters(),
      page: this.currentPage(),
      pageSize: this.pageSize(),
      version: this.orders(),
    })),
    (query) => this.customers.list(query),
    { keepPrevious: true },
  );

  protected readonly opened = signal<CustomerSummary | null>(null);

  constructor() {
    // A page past the end of the list becomes the last one.
    effect(() => {
      const state = this.results.state();
      // The server cannot count what it skipped, so an empty page says there is nothing at all.
      if (state.status !== 'ready' || state.refreshing || this.currentPage() === 1) return;
      if (state.data.customers.length === 0) this.updateFilters({}, true);
    });
  }

  protected readonly csv = (): Observable<CsvRow[]> =>
    this.customers
      .listAll(this.filters())
      .pipe(
        map((customers) => [
          ['customer', 'email', 'phone', 'city', 'orders', 'spent', 'lastOrder'].map((column) =>
            this.transloco.translate(`admin.customers.${column}`),
          ),
          ...customers.map(({ name, email, phone, city, orders, spent, lastOrderAt }) => [
            name,
            email,
            phone,
            city,
            orders,
            spent,
            toDateText(new Date(lastOrderAt)),
          ]),
        ]),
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
}
