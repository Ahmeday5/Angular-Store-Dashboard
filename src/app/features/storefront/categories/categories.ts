import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { map } from 'rxjs';
import { ProductsService } from '../../../core/services/products.service';
import { loadable } from '../../../core/utils/loadable';
import { ErrorState } from '../../../shared/components/error-state/error-state';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { Skeleton } from '../../../shared/components/skeleton/skeleton';
import { summarizeCategories } from '../catalog-selections';
import { CategoryTile } from '../components/category-tile/category-tile';

@Component({
  selector: 'app-categories',
  imports: [CategoryTile, ErrorState, PageHeader, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header heading="Categories" summary="Pick a department to start browsing" />
    @let state = categories.state();
    @switch (state.status) {
      @case ('loading') {
        <app-skeleton variant="products" [count]="8" />
      }
      @case ('error') {
        <app-error-state [message]="state.message" (retry)="categories.reload()" />
      }
      @case ('ready') {
        <h2 class="visually-hidden">All categories</h2>
        <div class="row row-cols-2 row-cols-md-3 row-cols-xl-4 g-3 g-lg-4">
          @for (category of state.data; track category.slug) {
            <div class="col"><app-category-tile [category]="category" /></div>
          }
        </div>
      }
    }
  `,
})
export class Categories {
  private readonly catalog = inject(ProductsService);

  protected readonly categories = loadable(signal(null), () =>
    this.catalog.getAllProducts().pipe(map(summarizeCategories)),
  );
}
