import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { PercentagePipe } from '@core/i18n/format.pipes';
import { ProductSummary } from '@domain/catalog/product.model';
import { Price } from '@shared/catalog/price/price';
import { ImageFallback } from '@shared/directives/image-fallback';
import { QuantityStepper } from '@shared/ui/quantity-stepper/quantity-stepper';
import { Rating } from '@shared/ui/rating/rating';

/** Presentational only: cart and wishlist changes are handled by the parent. */
@Component({
  selector: 'app-product-card',
  imports: [
    ImageFallback,
    PercentagePipe,
    Price,
    QuantityStepper,
    Rating,
    RouterLink,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-card.html',
  styleUrl: './product-card.scss',
  host: { class: 'd-block h-100' },
})
export class ProductCard {
  readonly product = input.required<ProductSummary>();
  readonly wishlisted = input(false);
  readonly compared = input(false);
  /** How many are in the cart. Above zero, the add button becomes a stepper. */
  readonly quantity = input(0);

  /** These two emit the product's photo, so the parent can animate it. */
  readonly addToCart = output<HTMLImageElement>();
  readonly opened = output<HTMLImageElement>();
  readonly quantityChange = output<number>();
  readonly toggleWishlist = output<void>();
  readonly quickView = output<void>();
  readonly toggleCompare = output<void>();

  protected readonly soldOut = computed(() => this.product().stock === 0);
}
