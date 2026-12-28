import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductSummary } from '@domain/catalog/product.model';
import { ImageFallback } from '@shared/directives/image-fallback';
import { Price } from '@shared/catalog/price/price';
import { Rating } from '@shared/ui/rating/rating';

/** Presentational only: cart and wishlist changes are handled by the parent. */
@Component({
  selector: 'app-product-card',
  imports: [DecimalPipe, ImageFallback, Price, Rating, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-card.html',
  styleUrl: './product-card.scss',
  host: { class: 'd-block h-100' },
})
export class ProductCard {
  readonly product = input.required<ProductSummary>();
  readonly wishlisted = input(false);

  readonly addToCart = output<ProductSummary>();
  readonly toggleWishlist = output<ProductSummary>();

  protected readonly soldOut = computed(() => this.product().stock === 0);
}
