import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Params, Router } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { forkJoin, map, Observable, of } from 'rxjs';
import { CsvRow } from '@core/files/csv';
import { loadable } from '@core/http/loadable';
import { parseDateText, toDateText } from '@core/dates/date-text';
import { DayPipe, PluralPipe } from '@core/i18n/format.pipes';
import { catalogStats } from '@domain/catalog/catalog-stats';
import { ProductsService } from '@domain/catalog/products.service';
import { AdminOrdersService } from '@domain/orders/admin-orders.service';
import { changeRatio, DateRange, lastDays, toRange } from '@domain/orders/sales-report';
import { Reveal } from '@shared/motion/reveal';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { ExportButton } from '@shared/ui/export-button/export-button';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { BestSellers } from './best-sellers/best-sellers';
import { CategoryChart } from './category-chart/category-chart';
import { CategorySales } from './category-sales/category-sales';
import { KpiCard } from './kpi-card/kpi-card';
import { PeriodPicker } from './period-picker/period-picker';
import { RatingChart } from './rating-chart/rating-chart';
import { RecentOrders } from './recent-orders/recent-orders';
import { SalesChart } from './sales-chart/sales-chart';
import { StockHealth } from './stock-health/stock-health';

const PERIODS = [7, 30, 90];
const DEFAULT_PERIOD = 30;
const LIST_SIZE = 6;

@Component({
  selector: 'app-dashboard',
  imports: [
    BestSellers,
    CategoryChart,
    CategorySales,
    DayPipe,
    ErrorState,
    ExportButton,
    KpiCard,
    PageHeader,
    PeriodPicker,
    PluralPipe,
    RatingChart,
    RecentOrders,
    Reveal,
    SalesChart,
    Skeleton,
    StockHealth,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.html',
})
export class Dashboard {
  private readonly router = inject(Router);
  private readonly catalog = inject(ProductsService);
  private readonly orders = inject(AdminOrdersService);
  private readonly transloco = inject(TranslocoService);

  // Bound from the query string. Two dates that make sense win over a number of days.
  readonly days = input<string>();
  readonly from = input<string>();
  readonly to = input<string>();

  protected readonly periods = PERIODS;
  private readonly customRange = computed(() => toRange(this.from(), this.to()));
  /** Null for dates the visitor picked. */
  protected readonly period = computed(() => {
    if (this.customRange()) return null;
    const days = Number(this.days());
    return PERIODS.includes(days) ? days : DEFAULT_PERIOD;
  });
  protected readonly range = computed(
    () => this.customRange() ?? lastDays(this.period() ?? DEFAULT_PERIOD),
  );

  /** As dates, to be written out. */
  protected readonly rangeDates = computed(() => ({
    from: parseDateText(this.range().from) ?? new Date(),
    to: parseDateText(this.range().to) ?? new Date(),
  }));

  protected readonly stock = loadable(this.catalog.version, () =>
    this.catalog.getAllProducts().pipe(map(catalogStats)),
  );

  /** Follows the orders, so one placed in the storefront shows up here straight away. */
  protected readonly sales = loadable(
    computed(() => ({ range: this.range(), version: this.orders.version() })),
    ({ range }) =>
      forkJoin([
        this.orders.report(range),
        this.orders.list({ page: 1, pageSize: LIST_SIZE }),
        this.orders.summary(),
      ]).pipe(
        map(([report, latest, summary]) => {
          const { totals, previous } = report;
          return {
            ...report,
            changes: {
              revenue: changeRatio(totals.revenue, previous.revenue),
              orders: changeRatio(totals.orders, previous.orders),
              averageOrder: changeRatio(totals.averageOrder, previous.averageOrder),
            },
            awaiting: summary.orders.pending,
            bestSellers: report.products.slice(0, LIST_SIZE),
            recent: latest.orders,
          };
        }),
      ),
    { keepPrevious: true },
  );

  /** One row per day of the chart. */
  protected readonly csv = (): Observable<CsvRow[]> => {
    const state = this.sales.state();
    const days = state.status === 'ready' ? state.data.days : [];
    const columns = ['admin.overview.day', 'admin.overview.orders', 'admin.orders.totalUsd'];
    return of([
      columns.map((key) => this.transloco.translate(key)),
      ...days.map(({ date, orders, revenue }) => [toDateText(date), orders, revenue]),
    ]);
  };

  protected showPeriod(days: number): void {
    this.show({ days: days === DEFAULT_PERIOD ? null : days, from: null, to: null });
  }

  protected showRange({ from, to }: DateRange): void {
    this.show({ days: null, from, to });
  }

  private show(queryParams: Params): void {
    void this.router.navigate([], { queryParams, replaceUrl: true });
  }
}
