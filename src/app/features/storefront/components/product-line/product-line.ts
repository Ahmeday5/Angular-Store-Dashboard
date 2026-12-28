import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductSummary } from '@domain/catalog/product.model';
import { Price } from '@shared/catalog/price/price';
import { ImageFallback } from '@shared/directives/image-fallback';
import { CategoryNamePipe } from '@shared/catalog/category-name.pipe';

/** One product as a row, for the cart and wishlist. Project the row's actions as content. */
@Component({
  selector: 'app-product-line',
  imports: [CategoryNamePipe, ImageFallback, Price, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-flex gap-3 gap-md-4 py-4' },
  templateUrl: './product-line.html',
  styleUrl: './product-line.scss',
})
export class ProductLine {
  readonly product = input.required<ProductSummary>();
}
