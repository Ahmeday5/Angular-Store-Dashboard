import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { forkJoin, map } from 'rxjs';
import { loadable } from '@core/http/loadable';
import { NumberPipe } from '@core/i18n/format.pipes';
import { categoryStats } from '@domain/catalog/catalog-stats';
import { ProductsService } from '@domain/catalog/products.service';
import { TermPipe } from '@shared/catalog/term.pipe';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Rating } from '@shared/ui/rating/rating';
import { Skeleton } from '@shared/ui/skeleton/skeleton';

@Component({
  selector: 'app-admin-categories',
  imports: [
    ErrorState,
    NumberPipe,
    PageHeader,
    Rating,
    RouterLink,
    Skeleton,
    TermPipe,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-categories.html',
})
export class AdminCategories {
  private readonly catalog = inject(ProductsService);

  /** The API's category list, joined with figures from the full catalogue. */
  protected readonly categories = loadable(this.catalog.version, () =>
    forkJoin([this.catalog.getCategories(), this.catalog.getAllProducts()]).pipe(
      map(([categories, products]) => {
        const stats = new Map(categoryStats(products).map((item) => [item.slug, item]));
        return categories.map(({ slug }) => ({ slug, stats: stats.get(slug) }));
      }),
    ),
  );
}
