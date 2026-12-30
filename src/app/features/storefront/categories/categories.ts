import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { map } from 'rxjs';
import { loadable } from '@core/http/loadable';
import { summarizeCategories } from '@domain/catalog/catalog-selections';
import { ProductsService } from '@domain/catalog/products.service';
import { Reveal } from '@shared/motion/reveal';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { CategoryTile } from '../components/category-tile/category-tile';

@Component({
  selector: 'app-categories',
  imports: [CategoryTile, ErrorState, PageHeader, Reveal, Skeleton, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './categories.html',
})
export class Categories {
  private readonly catalog = inject(ProductsService);

  protected readonly categories = loadable(this.catalog.version, () =>
    this.catalog.getAllProducts().pipe(map(summarizeCategories)),
  );
}
