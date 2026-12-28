import { inject, Injectable } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { ToastService, ToastTone } from '@core/feedback/toast.service';
import { CartStore } from '@domain/cart/cart.store';
import { ProductSummary } from '@domain/catalog/product.model';
import { WishlistStore } from '@domain/wishlist/wishlist.store';
import { CartFlight } from '@shared/motion/cart-flight';

/** Cart and wishlist changes with the feedback shoppers see. */
@Injectable({ providedIn: 'root' })
export class ShopActions {
  private readonly cart = inject(CartStore);
  private readonly wishlist = inject(WishlistStore);
  private readonly toasts = inject(ToastService);
  private readonly transloco = inject(TranslocoService);
  private readonly flight = inject(CartFlight);

  /**
   * Returns false when all available stock is already in the cart. Pass the product's photo to
   * send it flying to the cart.
   */
  addToCart(product: ProductSummary, quantity = 1, photo?: HTMLImageElement): boolean {
    const added = this.cart.add(product, quantity);
    if (added > 0 && photo) this.flight.launch(photo);

    if (added === 0) this.tell('cart.full', product, 'info');
    else if (added < quantity) this.tell('cart.addedSome', product, 'info', added);
    else this.tell('cart.added', product);
    return added > 0;
  }

  /** Zero removes the product. */
  setQuantity(product: ProductSummary, quantity: number): void {
    if (quantity === 0) this.removeFromCart(product);
    else this.cart.setQuantity(product.id, quantity);
  }

  removeFromCart(product: ProductSummary): void {
    this.cart.remove(product.id);
    this.tell('cart.removed', product, 'info');
  }

  toggleWishlist(product: ProductSummary): void {
    if (this.wishlist.has(product.id)) {
      this.wishlist.remove(product.id);
      this.tell('wishlist.removed', product, 'info');
    } else {
      this.wishlist.add(product);
      this.tell('wishlist.added', product);
    }
  }

  moveToCart(product: ProductSummary): void {
    if (this.addToCart(product)) this.wishlist.remove(product.id);
  }

  private tell(key: string, { title }: ProductSummary, tone?: ToastTone, count?: number): void {
    this.toasts.show(this.transloco.translate(key, { title, count }), tone);
  }
}
