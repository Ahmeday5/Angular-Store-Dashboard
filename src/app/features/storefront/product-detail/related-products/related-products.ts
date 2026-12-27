import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ProductsService } from '../../../../core/services/products.service';
import { loadable } from '../../../../core/utils/loadable';
import { Skeleton } from '../../../../shared/components/skeleton/skeleton';
import { ProductGrid } from '../../components/product-grid/product-grid';

const COUNT = 4;

/** Supporting content: renders nothing if the request fails or there are no matches. */
@Component({
  selector: 'app-related-products',
  imports: [ProductGrid, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (state().status === 'loading') {
      <app-skeleton class="mt-6" variant="products" [count]="4" />
    } @else if (products().length > 0) {
      <section class="mt-6" aria-labelledby="related-title">
        <h2 id="related-title" class="mb-4">More like this</h2>
        <app-product-grid [products]="products()" />
      </section>
    }
  `,
})
export class RelatedProducts {
  private readonly catalog = inject(ProductsService);

  readonly category = input.required<string>();
  readonly excludeId = input.required<number>();

  /** One extra, in case the current product is among the results. */
  protected readonly state = loadable(this.category, (category) =>
    this.catalog.getProducts({ category, sort: 'rating-desc', page: 1, pageSize: COUNT + 1 }),
  ).state;

  protected readonly products = computed(() => {
    const state = this.state();
    if (state.status !== 'ready') return [];
    return state.data.products.filter((product) => product.id !== this.excludeId()).slice(0, COUNT);
  });
}
