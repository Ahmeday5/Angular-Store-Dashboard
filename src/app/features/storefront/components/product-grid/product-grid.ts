import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { ProductSummary } from '../../../../core/models/product.model';
import { WishlistStore } from '../../../../core/state/wishlist.store';
import { ProductCard } from '../../../../shared/components/product-card/product-card';
import { ShopActions } from '../../shop-actions';

@Component({
  selector: 'app-product-grid',
  imports: [ProductCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block' },
  template: `
    <div class="row row-cols-2 row-cols-md-3 row-cols-xl-4 g-3 g-lg-4">
      @for (product of products(); track product.id) {
        <div class="col">
          <app-product-card
            [product]="product"
            [wishlisted]="wishlist.has(product.id)"
            (addToCart)="actions.addToCart($event)"
            (toggleWishlist)="actions.toggleWishlist($event)"
          />
        </div>
      }
    </div>
  `,
})
export class ProductGrid {
  readonly products = input.required<readonly ProductSummary[]>();

  protected readonly wishlist = inject(WishlistStore);
  protected readonly actions = inject(ShopActions);
}
