import { DecimalPipe, formatDate } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, LOCALE_ID, signal } from '@angular/core';
import { forkJoin, map } from 'rxjs';
import { ProductsService } from '@domain/catalog/products.service';
import { loadable } from '@core/http/loadable';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { CategoryNamePipe } from '@shared/catalog/category-name.pipe';
import { byRating, inStock, onePerCategory } from '@domain/catalog/catalog-selections';
import { catalogStats } from '@domain/catalog/catalog-stats';
import {
  ProductListCard,
  ProductListItem,
} from '../components/product-list-card/product-list-card';
import { CategoryChart } from './category-chart/category-chart';
import { RatingChart } from './rating-chart/rating-chart';
import { StockHealth } from './stock-health/stock-health';

const LIST_SIZE = 5;

@Component({
  selector: 'app-dashboard',
  imports: [
    CategoryChart,
    CategoryNamePipe,
    DecimalPipe,
    ErrorState,
    PageHeader,
    ProductListCard,
    RatingChart,
    Skeleton,
    StockHealth,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.html',
})
export class Dashboard {
  private readonly catalog = inject(ProductsService);
  private readonly locale = inject(LOCALE_ID);

  protected readonly overview = loadable(signal(null), () =>
    forkJoin({
      products: this.catalog.getAllProducts(),
      recent: this.catalog.getRecentProducts(LIST_SIZE),
    }).pipe(
      map(({ products, recent }) => ({
        stats: catalogStats(products),
        featured: onePerCategory(byRating(inStock(products)))
          .slice(0, LIST_SIZE)
          .map((product): ProductListItem => ({
            product,
            note: `Rated ${product.rating.toFixed(1)}`,
          })),
        recent: recent.map((product): ProductListItem => ({
          product,
          note: `Added ${formatDate(product.meta.createdAt, 'mediumDate', this.locale)}`,
        })),
      })),
    ),
  );
}
