import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { MoneyPipe, NumberPipe } from '@core/i18n/format.pipes';
import { SortDirection, SortField } from '@domain/catalog/product.model';
import { ProductListPage, sortParam } from '@shared/catalog/product-list-page';
import { TermPipe } from '@shared/catalog/term.pipe';
import { ImageFallback } from '@shared/directives/image-fallback';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Pagination } from '@shared/ui/pagination/pagination';
import { Rating } from '@shared/ui/rating/rating';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { StockBadge } from '../components/stock-badge/stock-badge';
import { ProductPreview } from './product-preview/product-preview';

interface Column {
  field: SortField;
  /** Translation key. */
  label: string;
  /** Direction used on the first click. */
  firstSort: SortDirection;
}

const COLUMNS: readonly Column[] = [
  { field: 'title', label: 'admin.products.product', firstSort: 'asc' },
  { field: 'category', label: 'admin.products.category', firstSort: 'asc' },
  { field: 'price', label: 'admin.products.price', firstSort: 'desc' },
  { field: 'rating', label: 'admin.products.rating', firstSort: 'desc' },
  { field: 'stock', label: 'admin.products.stock', firstSort: 'asc' },
];

@Component({
  selector: 'app-admin-products',
  imports: [
    EmptyState,
    ErrorState,
    ImageFallback,
    MoneyPipe,
    NumberPipe,
    PageHeader,
    Pagination,
    ProductPreview,
    Rating,
    RouterLink,
    Skeleton,
    StockBadge,
    TermPipe,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-products.html',
  styleUrl: './admin-products.scss',
})
export class AdminProducts extends ProductListPage {
  protected override readonly pageSizes = [10, 25, 50];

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
