import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { map } from 'rxjs';
import { loadable } from '@core/http/loadable';
import { PluralPipe } from '@core/i18n/format.pipes';
import { catalogStats } from '@domain/catalog/catalog-stats';
import { ProductsService } from '@domain/catalog/products.service';
import { AdminOrdersStore } from '@domain/orders/admin-orders.store';
import { changeRatio, salesReport } from '@domain/orders/sales-report';
import { Reveal } from '@shared/motion/reveal';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { BestSellers } from './best-sellers/best-sellers';
import { CategoryChart } from './category-chart/category-chart';
import { KpiCard } from './kpi-card/kpi-card';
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
    ErrorState,
    KpiCard,
    PluralPipe,
    PageHeader,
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
  protected readonly orders = inject(AdminOrdersStore);

  /** Bound from the query string. */
  readonly days = input<string>();

  protected readonly periods = PERIODS;
  protected readonly period = computed(() => {
    const days = Number(this.days());
    return PERIODS.includes(days) ? days : DEFAULT_PERIOD;
  });

  protected readonly stock = loadable(signal(null), () =>
    this.catalog.getAllProducts().pipe(map(catalogStats)),
  );

  /** Follows the orders, so one placed in the storefront shows up here straight away. */
  protected readonly sales = computed(() => {
    const state = this.orders.state();
    if (state.status !== 'ready') return null;
    const report = salesReport(state.data, this.period());
    const { totals, previousTotals } = report;
    return {
      ...report,
      changes: {
        revenue: changeRatio(totals.revenue, previousTotals.revenue),
        orders: changeRatio(totals.orders, previousTotals.orders),
        averageOrder: changeRatio(totals.averageOrder, previousTotals.averageOrder),
      },
      awaiting: state.data.filter((order) => order.status === 'pending').length,
      bestSellers: report.products.slice(0, LIST_SIZE),
      recent: state.data.slice(0, LIST_SIZE),
    };
  });

  protected showPeriod(days: number): void {
    void this.router.navigate([], {
      queryParams: { days: days === DEFAULT_PERIOD ? null : days },
      replaceUrl: true,
    });
  }
}
