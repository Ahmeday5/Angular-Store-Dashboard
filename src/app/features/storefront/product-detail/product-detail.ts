import { DatePipe, DecimalPipe } from '@angular/common';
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
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { ProductsService } from '../../../core/services/products.service';
import { WishlistStore } from '../../../core/state/wishlist.store';
import { loadable } from '../../../core/utils/loadable';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { ErrorState } from '../../../shared/components/error-state/error-state';
import { Price } from '../../../shared/components/price/price';
import { QuantityStepper } from '../../../shared/components/quantity-stepper/quantity-stepper';
import { Rating } from '../../../shared/components/rating/rating';
import { CategoryNamePipe } from '../../../shared/pipes/category-name.pipe';
import { ShopActions } from '../shop-actions';
import { ProductGallery } from './product-gallery/product-gallery';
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

  private readonly productTitle = computed(() => {
    const state = this.product.state();
    return state.status === 'ready' ? state.data.title : null;
  });

  constructor() {
    const title = inject(Title);
    effect(() => {
      const productTitle = this.productTitle();
      if (productTitle) title.setTitle(`${productTitle} | Halden`);
    });
  }
}
