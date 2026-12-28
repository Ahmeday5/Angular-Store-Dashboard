import { computed, Injectable } from '@angular/core';
import { persistedList } from '@core/storage/persisted-signal';
import { isProductSummary, toProductSummary } from '@domain/catalog/product-summary';
import { ProductSummary } from '@domain/catalog/product.model';

@Injectable({ providedIn: 'root' })
export class WishlistStore {
  private readonly items = persistedList('halden.wishlist', isProductSummary);
  private readonly ids = computed(() => new Set(this.items().map((product) => product.id)));

  /** Most recently saved first. */
  readonly products = this.items.asReadonly();
  readonly count = computed(() => this.items().length);

  has(productId: number): boolean {
    return this.ids().has(productId);
  }

  add(product: ProductSummary): void {
    if (!this.has(product.id)) this.items.update((items) => [toProductSummary(product), ...items]);
  }

  remove(productId: number): void {
    this.items.update((items) => items.filter((product) => product.id !== productId));
  }
}
