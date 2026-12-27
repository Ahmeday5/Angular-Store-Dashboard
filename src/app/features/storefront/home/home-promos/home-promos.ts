import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductSummary } from '../../../../core/models/product.model';
import { ImageFallback } from '../../../../shared/directives/image-fallback';

@Component({
  selector: 'app-home-promos',
  imports: [DecimalPipe, ImageFallback, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block' },
  template: `
    <div class="row g-3 g-lg-4">
      @if (deal(); as product) {
        <div class="col-lg-7">
          <section class="promo deal rounded-4 p-4 p-md-5">
            <div>
              <h2>Save up to {{ product.discountPercentage | number: '1.0-0' }}%</h2>
              <p class="mb-4">See every product, biggest discount first.</p>
              <a
                class="btn btn-dark"
                routerLink="/shop/products"
                [queryParams]="{ sort: 'discount-desc' }"
                >Shop discounts</a
              >
            </div>
            <img appImageFallback [src]="product.thumbnail" alt="" loading="lazy" />
          </section>
        </div>
      }
      @if (fragrance(); as product) {
        <div class="col-lg-5">
          <section class="promo rounded-4 p-4 p-md-5 bg-primary-subtle">
            <div>
              <h2>Find a new scent</h2>
              <p class="mb-4">Fragrances from names you know.</p>
              <a
                class="btn btn-primary"
                routerLink="/shop/products"
                [queryParams]="{ category: 'fragrances' }"
                >Shop fragrances</a
              >
            </div>
            <img appImageFallback [src]="product.thumbnail" alt="" loading="lazy" />
          </section>
        </div>
      }
    </div>
  `,
  styles: `
    .promo {
      display: grid;
      grid-template-columns: 1fr minmax(6rem, 38%);
      align-items: center;
      gap: 1rem;
      height: 100%;
    }

    .deal {
      background: var(--app-accent);
    }

    img {
      width: 100%;
      max-height: 14rem;
      object-fit: contain;
    }
  `,
})
export class HomePromos {
  readonly deal = input<ProductSummary>();
  readonly fragrance = input<ProductSummary>();
}
