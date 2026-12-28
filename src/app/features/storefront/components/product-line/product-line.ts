import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductSummary } from '@domain/catalog/product.model';
import { Price } from '@shared/catalog/price/price';
import { TermPipe } from '@shared/catalog/term.pipe';
import { ImageFallback } from '@shared/directives/image-fallback';

/** One product as a row, for the cart and wishlist. Project the row's actions as content. */
@Component({
  selector: 'app-product-line',
  imports: [ImageFallback, Price, RouterLink, TermPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-flex gap-3 gap-md-4 py-4' },
  templateUrl: './product-line.html',
  styleUrl: './product-line.scss',
})
export class ProductLine {
  readonly product = input.required<ProductSummary>();
}
