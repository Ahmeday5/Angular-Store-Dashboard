import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ImageFallback } from '../../../../shared/directives/image-fallback';
import { CategoryNamePipe } from '../../../../shared/pipes/category-name.pipe';
import { CategorySummary } from '../../catalog-selections';

@Component({
  selector: 'app-category-tile',
  imports: [CategoryNamePipe, ImageFallback, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block h-100' },
  template: `
    <a
      class="card card-interactive h-100 overflow-hidden text-reset text-decoration-none"
      routerLink="/shop/products"
      [queryParams]="{ category: category().slug }"
    >
      <div class="product-media ratio ratio-4x3">
        <img appImageFallback [src]="category().image" alt="" loading="lazy" decoding="async" />
      </div>
      <div class="card-body p-3">
        <h3 class="h5 mb-1">{{ category().slug | categoryName }}</h3>
        <p class="small text-secondary mb-0">{{ category().count }} products</p>
      </div>
    </a>
  `,
})
export class CategoryTile {
  readonly category = input.required<CategorySummary>();
}
