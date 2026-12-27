import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Params, Router, RouterLink } from '@angular/router';
import { catchError, debounceTime, filter, map, of, Subject } from 'rxjs';
import {
  ProductQuery,
  ProductSort,
  SortDirection,
  SortField,
} from '../../../core/models/product.model';
import { ProductsService } from '../../../core/services/products.service';
import { loadable } from '../../../core/utils/loadable';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { ErrorState } from '../../../shared/components/error-state/error-state';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { Pagination } from '../../../shared/components/pagination/pagination';
import { Rating } from '../../../shared/components/rating/rating';
import { Skeleton } from '../../../shared/components/skeleton/skeleton';
import { ImageFallback } from '../../../shared/directives/image-fallback';
import { CategoryNamePipe } from '../../../shared/pipes/category-name.pipe';
import { ProductListPage, sortParam } from '../../products/product-list-page';
import { StockBadge } from '../components/stock-badge/stock-badge';
import { ProductPreview } from './product-preview/product-preview';

interface Column {
  field: SortField;
  label: string;
  /** Direction used on the first click. */
  firstSort: SortDirection;
}

const COLUMNS: readonly Column[] = [
  { field: 'title', label: 'Product', firstSort: 'asc' },
  { field: 'category', label: 'Category', firstSort: 'asc' },
  { field: 'price', label: 'Price', firstSort: 'desc' },
  { field: 'rating', label: 'Rating', firstSort: 'desc' },
  { field: 'stock', label: 'Stock', firstSort: 'asc' },
];

@Component({
  selector: 'app-admin-products',
  imports: [
    CategoryNamePipe,
    CurrencyPipe,
    EmptyState,
    ErrorState,
    ImageFallback,
    PageHeader,
    Pagination,
    ProductPreview,
    Rating,
    RouterLink,
    Skeleton,
    StockBadge,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-products.html',
  styleUrl: './admin-products.scss',
})
export class AdminProducts extends ProductListPage {
  protected override readonly pageSize = 10;

  protected readonly columns = computed(() => {
    const active = this.activeSort();
    return COLUMNS.map((column) => ({
      ...column,
      direction: active?.field === column.field ? active.direction : null,
    }));
  });

  protected readonly previewId = signal<number | null>(null);

  protected toggleSort(column: Column & { direction: SortDirection | null }): void {
    const reversed = column.direction === 'asc' ? 'desc' : 'asc';
    const direction = column.direction ? reversed : column.firstSort;
    this.updateFilters({ sort: sortParam(column.field, direction) });
  }
}
