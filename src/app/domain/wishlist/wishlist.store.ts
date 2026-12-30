import { HttpClient } from '@angular/common/http';
import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { Observable } from 'rxjs';
import { ProductSummary } from '@contract/api';
import { API_URL } from '@core/config/api';
import { ToastService } from '@core/feedback/toast.service';
import { messageKeyOf } from '@core/http/api-error';
import { DataChanges } from '@core/sync/data-changes';

const WISHLIST_URL = `${API_URL}/wishlist`;

/** Saved products, kept on the server. Changes show at once. */
@Injectable({ providedIn: 'root' })
export class WishlistStore {
  private readonly http = inject(HttpClient);
  private readonly changes = inject(DataChanges);
  private readonly toasts = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  private readonly items = signal<readonly ProductSummary[]>([]);
  private readonly ids = computed(() => new Set(this.items().map((product) => product.id)));

  readonly status = signal<'loading' | 'ready' | 'error'>('loading');
  /** Most recently saved first. */
  readonly products = this.items.asReadonly();
  readonly count = computed(() => this.items().length);

  constructor() {
    const session = this.changes.version('session');
    effect(() => {
      session();
      untracked(() => this.reload());
    });
    this.changes.fromOtherTabs('wishlist').subscribe(() => this.reload());
  }

  reload(): void {
    this.http.get<ProductSummary[]>(WISHLIST_URL).subscribe({
      next: (products) => {
        this.items.set(products);
        this.status.set('ready');
      },
      error: () => this.status.update((status) => (status === 'ready' ? status : 'error')),
    });
  }

  has(productId: number): boolean {
    return this.ids().has(productId);
  }

  add(product: ProductSummary): void {
    if (this.has(product.id)) return;
    this.items.update((items) => [product, ...items]);
    this.save(this.http.put(`${WISHLIST_URL}/${product.id}`, null));
  }

  remove(productId: number): void {
    this.items.update((items) => items.filter((product) => product.id !== productId));
    this.save(this.http.delete(`${WISHLIST_URL}/${productId}`));
  }

  private save(request: Observable<unknown>): void {
    request.subscribe({
      next: () => this.changes.announce('wishlist'),
      error: (error: unknown) => {
        this.toasts.show(this.transloco.translate(messageKeyOf(error)), 'danger');
        this.reload();
      },
    });
  }
}
