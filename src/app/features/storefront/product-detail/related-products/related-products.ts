import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { loadable } from '@core/http/loadable';
import { ProductsService } from '@domain/catalog/products.service';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { ProductGrid } from '../../components/product-grid/product-grid';

const COUNT = 4;

/** Supporting content: renders nothing if the request fails or there are no matches. */
@Component({
  selector: 'app-related-products',
  imports: [ProductGrid, Skeleton, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './related-products.html',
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
