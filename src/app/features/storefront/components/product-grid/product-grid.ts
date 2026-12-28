import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { CartStore } from '@domain/cart/cart.store';
import { ProductSummary } from '@domain/catalog/product.model';
import { WishlistStore } from '@domain/wishlist/wishlist.store';
import { Reveal } from '@shared/motion/reveal';
import { ProductPhotoTransition } from '../../product-photo-transition';
import { ShopActions } from '../../shop-actions';
import { ProductCard } from '../product-card/product-card';

@Component({
  selector: 'app-product-grid',
  imports: [ProductCard, Reveal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block' },
  templateUrl: './product-grid.html',
})
export class ProductGrid {
  readonly products = input.required<readonly ProductSummary[]>();

  protected readonly cart = inject(CartStore);
  protected readonly wishlist = inject(WishlistStore);
  protected readonly actions = inject(ShopActions);
  protected readonly transition = inject(ProductPhotoTransition);
}
