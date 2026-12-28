import { Injectable } from '@angular/core';
import { ProductSummary } from '@domain/catalog/product.model';

const TRANSITION_NAME = 'product-photo';

/**
 * Lets a product card's photo grow into the photo on the product page. The page opens before its
 * data arrives, so it borrows the card's photo until then.
 */
@Injectable({ providedIn: 'root' })
export class ProductPhotoTransition {
  private opened: ProductSummary | null = null;
  private photo: HTMLElement | null = null;

  /** Call it when a link to the product is followed. */
  start(product: ProductSummary, photo: HTMLElement): void {
    // Two elements with one name would cancel the transition.
    this.photo?.style.removeProperty('view-transition-name');
    photo.style.setProperty('view-transition-name', TRANSITION_NAME);
    this.photo = photo;
    this.opened = product;
  }

  /** The product, if it was opened from a card. */
  preview(id: number): ProductSummary | null {
    return this.opened?.id === id ? this.opened : null;
  }
}
