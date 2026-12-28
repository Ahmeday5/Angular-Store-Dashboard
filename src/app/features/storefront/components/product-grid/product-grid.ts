import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { ProductSummary } from '@domain/catalog/product.model';
import { WishlistStore } from '@domain/wishlist/wishlist.store';
import { ProductCard } from '../product-card/product-card';
import { ShopActions } from '../../shop-actions';

@Component({
  selector: 'app-product-grid',
  imports: [ProductCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block' },
  templateUrl: './product-grid.html',
})
export class ProductGrid {
  readonly products = input.required<readonly ProductSummary[]>();

  protected readonly wishlist = inject(WishlistStore);
  protected readonly actions = inject(ShopActions);
}
