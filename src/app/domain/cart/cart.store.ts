import { computed, Injectable } from '@angular/core';
import { persistedList } from '@core/storage/persisted-signal';
import { listPrice } from '@domain/catalog/pricing';
import { isProductSummary, toProductSummary } from '@domain/catalog/product-summary';
import { ProductSummary } from '@domain/catalog/product.model';

export interface CartLine {
  product: ProductSummary;
  quantity: number;
}

@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly items = persistedList('halden.cart', isCartLine);
  private readonly quantities = computed(
    () => new Map(this.items().map(({ product, quantity }) => [product.id, quantity])),
  );

  readonly lines = this.items.asReadonly();
  readonly count = computed(() => this.sum((line) => line.quantity));
  /** Before discounts. */
  readonly subtotal = computed(() =>
    this.sum(
      ({ product, quantity }) => listPrice(product.price, product.discountPercentage) * quantity,
    ),
  );
  readonly total = computed(() => this.sum((line) => line.product.price * line.quantity));

  quantityOf(productId: number): number {
    return this.quantities().get(productId) ?? 0;
  }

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

  /** Limited to the available stock. Zero removes the product. */
  setQuantity(productId: number, quantity: number): void {
    if (quantity <= 0) {
      this.remove(productId);
      return;
    }
    this.items.update((lines) =>
      lines.map((line) =>
        line.product.id === productId
          ? { ...line, quantity: Math.min(quantity, line.product.stock) }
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

  private sum(amount: (line: CartLine) => number): number {
    return this.items().reduce((total, line) => total + amount(line), 0);
  }
}

/** Saved data can be edited by hand, so quantities are checked against the stock too. */
function isCartLine(value: unknown): value is CartLine {
  if (typeof value !== 'object' || value === null) return false;
  const { product, quantity } = value as Partial<Record<keyof CartLine, unknown>>;
  return (
    isProductSummary(product) &&
    Number.isInteger(quantity) &&
    Number(quantity) > 0 &&
    Number(quantity) <= product.stock
  );
}
