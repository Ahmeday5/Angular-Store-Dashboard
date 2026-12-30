import { HttpClient } from '@angular/common/http';
import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { TranslocoService } from '@jsverse/transloco';
import { filter, firstValueFrom, Observable } from 'rxjs';
import { Cart, CartLine, ProductSummary } from '@contract/api';
import { API_URL } from '@core/config/api';
import { ToastService } from '@core/feedback/toast.service';
import { messageKeyOf } from '@core/http/api-error';
import { DataChanges } from '@core/sync/data-changes';
import { listPrice } from '@domain/catalog/pricing';

export type { CartLine };

const CART_URL = `${API_URL}/cart`;
const EMPTY: Cart = { lines: [], unavailable: [] };

/** The cart kept on the server. Changes show at once, and are put right if the server refuses. */
@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly http = inject(HttpClient);
  private readonly changes = inject(DataChanges);
  private readonly toasts = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  private readonly cart = signal<Cart>(EMPTY);
  /** Changes on their way to the server. Until the last one is answered, answers are old news. */
  private pending = 0;

  readonly status = signal<'loading' | 'ready' | 'error'>('loading');
  private readonly loaded$ = toObservable(this.status).pipe(
    filter((status) => status !== 'loading'),
  );
  private readonly quantities = computed(
    () => new Map(this.lines().map(({ product, quantity }) => [product.id, quantity])),
  );

  readonly lines = computed(() => this.cart().lines);
  /** Added earlier, and sold out since. */
  readonly unavailable = computed(() => this.cart().unavailable);
  readonly count = computed(() => this.sum((line) => line.quantity));
  /** Before discounts. */
  readonly subtotal = computed(() =>
    this.sum(
      ({ product, quantity }) => listPrice(product.price, product.discountPercentage) * quantity,
    ),
  );
  readonly total = computed(() => this.sum((line) => line.product.price * line.quantity));

  constructor() {
    const session = this.changes.version('session');
    // Loads on the first visit, and again when someone signs in or out.
    effect(() => {
      session();
      untracked(() => this.reload());
    });
    this.changes.fromOtherTabs('cart').subscribe(() => this.reload());
  }

  reload(): void {
    this.http.get<Cart>(CART_URL).subscribe({
      next: (cart) => this.accept(cart),
      error: () => this.status.update((status) => (status === 'ready' ? status : 'error')),
    });
  }

  /** Resolves once the cart has arrived, or could not be loaded. */
  async loaded(): Promise<void> {
    await firstValueFrom(this.loaded$);
  }

  quantityOf(productId: number): number {
    return this.quantities().get(productId) ?? 0;
  }

  /** Adds up to the available stock and returns how many were added. */
  add(product: ProductSummary, quantity = 1): number {
    const inCart = this.quantityOf(product.id);
    const added = Math.max(0, Math.min(quantity, product.stock - inCart));
    if (added === 0) return 0;

    if (inCart === 0) {
      this.cart.update((cart) => ({ ...cart, lines: [...cart.lines, { product, quantity: 0 }] }));
    }
    this.setQuantity(product.id, inCart + added);
    return added;
  }

  /** Limited to the available stock. Zero removes the product. */
  setQuantity(productId: number, quantity: number): void {
    const stock = this.lines().find(({ product }) => product.id === productId)?.product.stock ?? 0;
    const allowed = Math.max(0, Math.min(quantity, stock));
    this.cart.update(({ lines, unavailable }) => ({
      lines:
        allowed === 0
          ? lines.filter(({ product }) => product.id !== productId)
          : lines.map((line) =>
              line.product.id === productId ? { ...line, quantity: allowed } : line,
            ),
      unavailable: unavailable.filter(({ id }) => id !== productId || allowed > 0),
    }));
    this.save(this.http.put<Cart>(`${CART_URL}/${productId}`, { quantity: allowed }));
  }

  remove(productId: number): void {
    this.setQuantity(productId, 0);
  }

  clear(): void {
    this.cart.set(EMPTY);
    this.save(this.http.delete<null>(CART_URL));
  }

  private save(request: Observable<Cart | null>): void {
    this.pending++;
    request.subscribe({
      next: (cart) => {
        this.pending--;
        this.accept(cart ?? EMPTY);
        this.changes.announce('cart');
      },
      error: (error: unknown) => {
        this.pending--;
        this.toasts.show(this.transloco.translate(messageKeyOf(error)), 'danger');
        this.reload();
      },
    });
  }

  private accept(cart: Cart): void {
    if (this.pending > 0) return;
    this.cart.set(cart);
    this.status.set('ready');
  }

  private sum(amount: (line: CartLine) => number): number {
    return this.lines().reduce((total, line) => total + amount(line), 0);
  }
}
