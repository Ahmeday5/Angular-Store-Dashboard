import { inject, Injectable } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { ToastService, ToastTone } from '@core/feedback/toast.service';
import { CartStore } from '@domain/cart/cart.store';
import { CompareStore, MAX_COMPARED } from '@domain/catalog/compare.store';
import { ProductSummary } from '@domain/catalog/product.model';
import { WishlistStore } from '@domain/wishlist/wishlist.store';
import { CartDrawerStore } from '@shared/cart/cart-drawer.store';
import { CartFlight } from '@shared/motion/cart-flight';

/** Cart and wishlist changes with the feedback shoppers see. */
@Injectable({ providedIn: 'root' })
export class ShopActions {
  private readonly cart = inject(CartStore);
  private readonly wishlist = inject(WishlistStore);
  private readonly compare = inject(CompareStore);
  private readonly drawer = inject(CartDrawerStore);
  private readonly toasts = inject(ToastService);
  private readonly transloco = inject(TranslocoService);
  private readonly flight = inject(CartFlight);

  /**
   * Opens the side cart, once the photo has landed in it. Returns false when all available stock is already in the cart. Pass the product's photo to
   * send it flying to the cart.
   */
  addToCart(product: ProductSummary, quantity = 1, photo?: HTMLImageElement): boolean {
    const added = this.cart.add(product, quantity);
    if (added === 0) {
      this.tell('cart.full', product, 'info');
      return false;
    }
    if (added < quantity) this.tell('cart.addedSome', product, 'info', added);
    const landed = photo ? this.flight.launch(photo) : Promise.resolve();
    void landed.then(() => this.drawer.open());
    return true;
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

  toggleCompare(product: ProductSummary): void {
    if (this.compare.has(product.id)) this.compare.remove(product.id);
    else if (!this.compare.add(product.id)) {
      this.tell('compare.full', product, 'info', MAX_COMPARED);
    }
  }

  moveToCart(product: ProductSummary): void {
    if (this.addToCart(product)) this.wishlist.remove(product.id);
  }

  private tell(key: string, { title }: ProductSummary, tone?: ToastTone, count?: number): void {
    this.toasts.show(this.transloco.translate(key, { title, count }), tone);
  }
}
