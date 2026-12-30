import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  numberAttribute,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { ToastService } from '@core/feedback/toast.service';
import { loadable } from '@core/http/loadable';
import { DayPipe, NumberPipe, PercentagePipe } from '@core/i18n/format.pipes';
import { PageMetadata } from '@core/seo/page-metadata.service';
import { CompareStore } from '@domain/catalog/compare.store';
import { Product } from '@domain/catalog/product.model';
import { ProductsService } from '@domain/catalog/products.service';
import { RecentlyViewedStore } from '@domain/catalog/recently-viewed.store';
import { stockLevel } from '@domain/catalog/stock';
import { WishlistStore } from '@domain/wishlist/wishlist.store';
import { Price } from '@shared/catalog/price/price';
import { ProductGallery } from '@shared/catalog/product-gallery/product-gallery';
import { TermPipe } from '@shared/catalog/term.pipe';
import { Reveal } from '@shared/motion/reveal';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { QuantityStepper } from '@shared/ui/quantity-stepper/quantity-stepper';
import { Rating } from '@shared/ui/rating/rating';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { RecentlyViewed } from '../components/recently-viewed/recently-viewed';
import { ProductPhotoTransition } from '../product-photo-transition';
import { ShopActions } from '../shop-actions';
import { RelatedProducts } from './related-products/related-products';
import { ReviewForm } from './review-form/review-form';

@Component({
  selector: 'app-product-detail',
  imports: [
    DayPipe,
    EmptyState,
    ErrorState,
    NumberPipe,
    PercentagePipe,
    Price,
    ProductGallery,
    QuantityStepper,
    Rating,
    RecentlyViewed,
    RelatedProducts,
    Reveal,
    ReviewForm,
    RouterLink,
    Skeleton,
    TermPipe,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-detail.html',
  styleUrl: './product-detail.scss',
})
export class ProductDetail {
  private readonly catalog = inject(ProductsService);
  private readonly transition = inject(ProductPhotoTransition);
  private readonly toasts = inject(ToastService);
  private readonly transloco = inject(TranslocoService);
  protected readonly wishlist = inject(WishlistStore);
  protected readonly compare = inject(CompareStore);
  protected readonly actions = inject(ShopActions);

  /** Bound from the route. */
  readonly id = input.required({ transform: numberAttribute });

  protected readonly product = loadable(this.id, (id) => this.catalog.getProduct(id));
  protected readonly preview = computed(() => this.transition.preview(this.id()));
  protected readonly stockLevel = stockLevel;
  /** The product again, after the visitor has added a review. */
  protected readonly reviewed = linkedSignal<number, Product | null>({
    source: this.id,
    computation: () => null,
  });

  /** Starts again at 1 when the shopper opens another product. */
  protected readonly quantity = linkedSignal({ source: this.id, computation: () => 1 });

  constructor() {
    const metadata = inject(PageMetadata);
    const recent = inject(RecentlyViewedStore);
    effect(() => {
      const state = this.product.state();
      if (state.status !== 'ready') return;
      metadata.set(state.data);
      untracked(() => recent.record(state.data.id));
    });
  }

  /** The phone's own share sheet where there is one, and a copied link elsewhere. */
  protected async share(title: string): Promise<void> {
    const url = location.origin + location.pathname;
    if (typeof navigator.share === 'function') {
      // Rejects when the visitor closes the sheet.
      await navigator.share({ title, url }).catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      this.toasts.show(this.transloco.translate('product.linkCopied'));
    } catch {
      this.toasts.show(this.transloco.translate('errors.generic'), 'danger');
    }
  }
}
