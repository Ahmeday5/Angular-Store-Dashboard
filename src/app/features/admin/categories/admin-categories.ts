import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin, map } from 'rxjs';
import { ProductsService } from '../../../core/services/products.service';
import { loadable } from '../../../core/utils/loadable';
import { ErrorState } from '../../../shared/components/error-state/error-state';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { Rating } from '../../../shared/components/rating/rating';
import { Skeleton } from '../../../shared/components/skeleton/skeleton';
import { CategoryNamePipe } from '../../../shared/pipes/category-name.pipe';
import { categoryStats } from '../catalog-stats';

@Component({
  selector: 'app-admin-categories',
  imports: [CategoryNamePipe, DecimalPipe, ErrorState, PageHeader, Rating, RouterLink, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-categories.html',
})
export class AdminCategories {
  private readonly catalog = inject(ProductsService);

  /** The API's category list, joined with figures from the full catalogue. */
  protected readonly categories = loadable(signal(null), () =>
    forkJoin([this.catalog.getCategories(), this.catalog.getAllProducts()]).pipe(
      map(([categories, products]) => {
        const stats = new Map(categoryStats(products).map((item) => [item.slug, item]));
        return categories.map(({ slug }) => ({ slug, stats: stats.get(slug) }));
      }),
    ),
  );
}
