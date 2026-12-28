import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ProductSort } from '@domain/catalog/product.model';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Pagination } from '@shared/ui/pagination/pagination';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { CategoryNamePipe } from '@shared/catalog/category-name.pipe';
import { ProductListPage } from '@shared/catalog/product-list-page';
import { ProductGrid } from '../components/product-grid/product-grid';

const SORT_OPTIONS: readonly { value: ProductSort; label: string }[] = [
  { value: 'rating-desc', label: 'Top rated' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'discount-desc', label: 'Biggest discount' },
];

@Component({
  selector: 'app-products',
  imports: [
    CategoryNamePipe,
    EmptyState,
    ErrorState,
    PageHeader,
    Pagination,
    ProductGrid,
    Skeleton,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './products.html',
})
export class Products extends ProductListPage {
  protected override readonly pageSize = 12;
  protected readonly sortOptions = SORT_OPTIONS;
}
