import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  numberAttribute,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { loadable } from '@core/http/loadable';
import { DayPipe, NumberPipe, PercentagePipe } from '@core/i18n/format.pipes';
import { PageMetadata } from '@core/seo/page-metadata.service';
import { ProductsService } from '@domain/catalog/products.service';
import { stockLevel } from '@domain/catalog/stock';
import { WishlistStore } from '@domain/wishlist/wishlist.store';
import { Price } from '@shared/catalog/price/price';
import { ProductGallery } from '@shared/catalog/product-gallery/product-gallery';
import { TermPipe } from '@shared/catalog/term.pipe';
import { Reveal } from '@shared/motion/reveal';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { QuantityStepper } from '@shared/ui/quantity-stepper/quantity-stepper';
import { Rating } from '@shared/ui/rating/rating';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { ProductPhotoTransition } from '../product-photo-transition';
import { ShopActions } from '../shop-actions';
import { RelatedProducts } from './related-products/related-products';

@Component({
  selector: 'app-product-detail',
  imports: [
    DayPipe,
    EmptyState,
    ErrorState,
    NumberPipe,
    PercentagePipe,
    Price,
    ProductGallery,
    QuantityStepper,
    Rating,
    RelatedProducts,
    Reveal,
    RouterLink,
    Skeleton,
    TermPipe,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-detail.html',
  styleUrl: './product-detail.scss',
})
export class ProductDetail {
  private readonly catalog = inject(ProductsService);
  private readonly transition = inject(ProductPhotoTransition);
  protected readonly wishlist = inject(WishlistStore);
  protected readonly actions = inject(ShopActions);

  /** Bound from the route. */
  readonly id = input.required({ transform: numberAttribute });

  protected readonly product = loadable(this.id, (id) => this.catalog.getProduct(id));
  protected readonly preview = computed(() => this.transition.preview(this.id()));
  protected readonly stockLevel = stockLevel;

  /** Starts again at 1 when the shopper opens another product. */
  protected readonly quantity = linkedSignal({ source: this.id, computation: () => 1 });

  constructor() {
    const metadata = inject(PageMetadata);
    effect(() => {
      const state = this.product.state();
      if (state.status === 'ready') metadata.set(state.data);
    });
  }
}
