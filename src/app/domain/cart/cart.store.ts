import { computed, Injectable } from '@angular/core';
import { ProductSummary } from '@domain/catalog/product.model';
import { listPrice } from '@domain/catalog/pricing';
import { isProductSummary, toProductSummary } from '@domain/catalog/product-summary';
import { persistedList } from '@core/storage/persisted-signal';

export interface CartLine {
  product: ProductSummary;
  quantity: number;
}

@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly items = persistedList('halden.cart', isCartLine);

  readonly lines = this.items.asReadonly();
  readonly count = computed(() => this.sum((line) => line.quantity));
  /** Before discounts. */
  readonly subtotal = computed(() =>
    this.sum(
      ({ product, quantity }) => listPrice(product.price, product.discountPercentage) * quantity,
    ),
  );
  readonly total = computed(() => this.sum((line) => line.product.price * line.quantity));
  readonly savings = computed(() => this.subtotal() - this.total());

  /** Adds up to the available stock and returns how many were added. */
  add(product: ProductSummary, quantity = 1): number {
    const inCart = this.quantityOf(product.id);
    const added = Math.max(0, Math.min(quantity, product.stock - inCart));
    if (added === 0) return 0;

    if (inCart > 0) this.setQuantity(product.id, inCart + added);
    else {
      const line: CartLine = { product: toProductSummary(product), quantity: added };
      this.items.update((lines) => [...lines, line]);
    }
    return added;
  }

  setQuantity(productId: number, quantity: number): void {
    this.items.update((lines) =>
      lines.map((line) =>
        line.product.id === productId
          ? { ...line, quantity: Math.min(Math.max(1, quantity), line.product.stock) }
          : line,
      ),
    );
  }

  remove(productId: number): void {
    this.items.update((lines) => lines.filter((line) => line.product.id !== productId));
  }

  clear(): void {
    this.items.set([]);
  }

  private quantityOf(productId: number): number {
    return this.items().find((line) => line.product.id === productId)?.quantity ?? 0;
  }

  private sum(amount: (line: CartLine) => number): number {
    return this.items().reduce((total, line) => total + amount(line), 0);
  }
}

function isCartLine(value: unknown): value is CartLine {
  if (typeof value !== 'object' || value === null) return false;
  const line = value as Partial<Record<keyof CartLine, unknown>>;
  return (
    isProductSummary(line.product) && Number.isInteger(line.quantity) && Number(line.quantity) > 0
  );
}
