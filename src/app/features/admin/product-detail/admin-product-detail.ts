import { DatePipe, DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  numberAttribute,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageMetadata } from '@core/seo/page-metadata.service';
import { ProductsService } from '@domain/catalog/products.service';
import { loadable } from '@core/http/loadable';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Price } from '@shared/catalog/price/price';
import { Rating } from '@shared/ui/rating/rating';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { CategoryNamePipe } from '@shared/catalog/category-name.pipe';
import { ProductGallery } from '@shared/catalog/product-gallery/product-gallery';
import { StockBadge } from '../components/stock-badge/stock-badge';

@Component({
  selector: 'app-admin-product-detail',
  imports: [
    CategoryNamePipe,
    DatePipe,
    DecimalPipe,
    EmptyState,
    ErrorState,
    PageHeader,
    Price,
    ProductGallery,
    Rating,
    RouterLink,
    Skeleton,
    StockBadge,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-product-detail.html',
})
export class AdminProductDetail {
  private readonly catalog = inject(ProductsService);

  /** Bound from the route. */
  readonly id = input.required({ transform: numberAttribute });

  protected readonly product = loadable(this.id, (id) => this.catalog.getProduct(id));

  constructor() {
    const metadata = inject(PageMetadata);
    effect(() => {
      const state = this.product.state();
      if (state.status === 'ready') metadata.set(state.data.title, state.data.description);
    });
  }
}
