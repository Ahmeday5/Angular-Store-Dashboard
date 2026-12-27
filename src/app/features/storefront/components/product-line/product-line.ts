import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductSummary } from '../../../../core/models/product.model';
import { Price } from '../../../../shared/components/price/price';
import { ImageFallback } from '../../../../shared/directives/image-fallback';
import { CategoryNamePipe } from '../../../../shared/pipes/category-name.pipe';

/** One product as a row, for the cart and wishlist. Project the row's actions as content. */
@Component({
  selector: 'app-product-line',
  imports: [CategoryNamePipe, ImageFallback, Price, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-flex gap-3 gap-md-4 py-4' },
  template: `
    <a
      class="media product-media ratio ratio-1x1 rounded-3 overflow-hidden flex-shrink-0"
      tabindex="-1"
      aria-hidden="true"
      [routerLink]="['/shop/product', product().id]"
    >
      <img appImageFallback [src]="product().thumbnail" alt="" />
    </a>
    <div
      class="flex-grow-1 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3"
    >
      <div>
        <h2 class="h5 mb-1">
          <a class="text-reset" [routerLink]="['/shop/product', product().id]">{{
            product().title
          }}</a>
        </h2>
        <p class="small text-secondary mb-2">{{ product().category | categoryName }}</p>
        <app-price [amount]="product().price" [discountPercentage]="product().discountPercentage" />
      </div>
      <div
        class="d-flex flex-wrap flex-md-nowrap align-items-center gap-1 gap-md-3 flex-md-shrink-0"
      >
        <ng-content />
      </div>
    </div>
  `,
  styles: `
    .media {
      width: clamp(5.5rem, 14vw, 7.5rem);
      align-self: flex-start;
    }
  `,
})
export class ProductLine {
  readonly product = input.required<ProductSummary>();
}
