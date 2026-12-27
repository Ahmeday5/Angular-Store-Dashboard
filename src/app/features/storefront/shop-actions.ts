import { inject, Injectable } from '@angular/core';
import { ProductSummary } from '../../core/models/product.model';
import { ToastService } from '../../core/services/toast.service';
import { CartStore } from '../../core/state/cart.store';
import { WishlistStore } from '../../core/state/wishlist.store';

/** Cart and wishlist changes with the feedback shoppers see. */
@Injectable({ providedIn: 'root' })
export class ShopActions {
  private readonly cart = inject(CartStore);
  private readonly wishlist = inject(WishlistStore);
  private readonly toasts = inject(ToastService);

  /** Returns false when all available stock is already in the cart. */
  addToCart(product: ProductSummary, quantity = 1): boolean {
    const added = this.cart.add(product, quantity);
    if (added === 0) {
      this.toasts.show(`All available stock of ${product.title} is in your cart`, 'info');
    } else if (added < quantity) {
      this.toasts.show(`Only ${added} more in stock, so we added ${added}`, 'info');
    } else {
      this.toasts.show(`${product.title} added to cart`);
    }
    return added > 0;
  }

  removeFromCart(product: ProductSummary): void {
    this.cart.remove(product.id);
    this.toasts.show(`${product.title} removed from cart`, 'info');
  }

  toggleWishlist(product: ProductSummary): void {
    if (this.wishlist.has(product.id)) {
      this.wishlist.remove(product.id);
      this.toasts.show(`${product.title} removed from wishlist`, 'info');
    } else {
      this.wishlist.add(product);
      this.toasts.show(`${product.title} saved to wishlist`);
    }
  }

  moveToCart(product: ProductSummary): void {
    if (this.addToCart(product)) this.wishlist.remove(product.id);
  }
}
