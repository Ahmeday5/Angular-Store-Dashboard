import { DatePipe, DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  linkedSignal,
  numberAttribute,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageMetadata } from '@core/seo/page-metadata.service';
import { ProductsService } from '@domain/catalog/products.service';
import { WishlistStore } from '@domain/wishlist/wishlist.store';
import { loadable } from '@core/http/loadable';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { Price } from '@shared/catalog/price/price';
import { QuantityStepper } from '@shared/ui/quantity-stepper/quantity-stepper';
import { Rating } from '@shared/ui/rating/rating';
import { CategoryNamePipe } from '@shared/catalog/category-name.pipe';
import { ShopActions } from '../shop-actions';
import { ProductGallery } from '@shared/catalog/product-gallery/product-gallery';
import { RelatedProducts } from './related-products/related-products';

const LOW_STOCK = 10;

@Component({
  selector: 'app-product-detail',
  imports: [
    CategoryNamePipe,
    DatePipe,
    DecimalPipe,
    EmptyState,
    ErrorState,
    Price,
    ProductGallery,
    QuantityStepper,
    Rating,
    RelatedProducts,
    RouterLink,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-detail.html',
})
export class ProductDetail {
  private readonly catalog = inject(ProductsService);
  protected readonly wishlist = inject(WishlistStore);
  protected readonly actions = inject(ShopActions);

  /** Bound from the route. */
  readonly id = input.required({ transform: numberAttribute });

  protected readonly product = loadable(this.id, (id) => this.catalog.getProduct(id));
  protected readonly lowStock = LOW_STOCK;

  /** Starts again at 1 when the shopper opens another product. */
  protected readonly quantity = linkedSignal({ source: this.id, computation: () => 1 });

  constructor() {
    const metadata = inject(PageMetadata);
    effect(() => {
      const state = this.product.state();
      if (state.status === 'ready') metadata.set(state.data.title, state.data.description);
    });
  }
}
