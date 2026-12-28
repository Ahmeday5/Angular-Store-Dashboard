import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { PluralPipe } from '@core/i18n/format.pipes';
import { ProductSort } from '@domain/catalog/product.model';
import { ProductListPage } from '@shared/catalog/product-list-page';
import { TermPipe } from '@shared/catalog/term.pipe';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Pagination } from '@shared/ui/pagination/pagination';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { ProductGrid } from '../components/product-grid/product-grid';

/** Labels are translation keys. */
const SORT_OPTIONS: readonly { value: ProductSort; label: string }[] = [
  { value: 'rating-desc', label: 'products.sorts.rating' },
  { value: 'price-asc', label: 'products.sorts.priceUp' },
  { value: 'price-desc', label: 'products.sorts.priceDown' },
  { value: 'discount-desc', label: 'products.sorts.discount' },
];

@Component({
  selector: 'app-products',
  imports: [
    EmptyState,
    ErrorState,
    PageHeader,
    Pagination,
    PluralPipe,
    ProductGrid,
    Skeleton,
    TermPipe,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './products.html',
})
export class Products extends ProductListPage {
  protected override readonly pageSizes = [12, 24, 48];
  protected readonly sortOptions = SORT_OPTIONS;
}
