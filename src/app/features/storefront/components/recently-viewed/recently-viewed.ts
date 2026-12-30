import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  untracked,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { loadable } from '@core/http/loadable';
import { ProductsService } from '@domain/catalog/products.service';
import { RecentlyViewedStore } from '@domain/catalog/recently-viewed.store';
import { ProductGrid } from '../product-grid/product-grid';

const COUNT = 4;

/** Products opened before this one. Renders nothing when there are none. */
@Component({
  selector: 'app-recently-viewed',
  imports: [ProductGrid, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './recently-viewed.html',
})
export class RecentlyViewed {
  private readonly catalog = inject(ProductsService);
  private readonly recent = inject(RecentlyViewedStore);

  /** The product on the page. */
  readonly excludeId = input<number>();

  private readonly ids = computed(() => {
    const exclude = this.excludeId();
    // Read once per page, or the product just opened would push another one out.
    return untracked(this.recent.ids)
      .filter((id) => id !== exclude)
      .slice(0, COUNT);
  });
  private readonly state = loadable(this.ids, (ids) => this.catalog.getByIds(ids)).state;
  protected readonly products = computed(() => {
    const state = this.state();
    return state.status === 'ready' ? state.data : [];
  });
}
