import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductSummary } from '../../../../core/models/product.model';
import { ImageFallback } from '../../../../shared/directives/image-fallback';

export interface ProductListItem {
  product: ProductSummary;
  note: string;
}

@Component({
  selector: 'app-product-list-card',
  imports: [CurrencyPipe, ImageFallback, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'card h-100' },
  template: `
    <div class="card-body px-4 pb-2">
      <h2 class="h5 mb-1">{{ heading() }}</h2>
      <p class="small text-secondary mb-0">{{ summary() }}</p>
    </div>
    <ul class="list-group list-group-flush">
      @for (item of items(); track item.product.id) {
        <li class="list-group-item p-0">
          <a
            class="list-group-item-action text-body d-flex align-items-center gap-3 px-4 py-2 text-decoration-none"
            [routerLink]="['/admin/products', item.product.id]"
          >
            <span class="thumb product-media ratio ratio-1x1 rounded overflow-hidden flex-shrink-0">
              <img appImageFallback [src]="item.product.thumbnail" alt="" loading="lazy" />
            </span>
            <span class="text-truncate me-auto">
              <span class="d-block text-truncate fw-semibold">{{ item.product.title }}</span>
              <span class="small text-secondary">{{ item.note }}</span>
            </span>
            <span class="tabular">{{ item.product.price | currency }}</span>
          </a>
        </li>
      }
    </ul>
  `,
  styles: `
    .thumb {
      width: 3rem;
    }
  `,
})
export class ProductListCard {
  readonly heading = input.required<string>();
  readonly summary = input.required<string>();
  readonly items = input.required<readonly ProductListItem[]>();
}
