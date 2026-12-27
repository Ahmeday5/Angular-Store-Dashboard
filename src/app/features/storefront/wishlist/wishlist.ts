import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WishlistStore } from '../../../core/state/wishlist.store';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { ProductLine } from '../components/product-line/product-line';
import { ShopActions } from '../shop-actions';

@Component({
  selector: 'app-wishlist',
  imports: [EmptyState, PageHeader, ProductLine, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header heading="Your wishlist" />
    @if (wishlist.count() > 0) {
      <ul class="list-unstyled border-top mb-0">
        @for (product of wishlist.products(); track product.id) {
          <li class="border-bottom">
            <app-product-line [product]="product">
              <button
                type="button"
                class="btn btn-primary"
                [disabled]="product.stock === 0"
                (click)="actions.moveToCart(product)"
              >
                {{ product.stock === 0 ? 'Sold out' : 'Move to cart' }}
              </button>
              <button
                type="button"
                class="btn btn-icon text-secondary"
                [attr.aria-label]="'Remove ' + product.title"
                (click)="actions.toggleWishlist(product)"
              >
                <i class="bi bi-trash3" aria-hidden="true"></i>
              </button>
            </app-product-line>
          </li>
        }
      </ul>
    } @else {
      <app-empty-state
        icon="bi-heart"
        title="Nothing saved yet"
        message="Tap the heart on a product to keep it here."
      >
        <a class="btn btn-primary" routerLink="/shop/products">Browse products</a>
      </app-empty-state>
    }
  `,
})
export class Wishlist {
  protected readonly wishlist = inject(WishlistStore);
  protected readonly actions = inject(ShopActions);
}
