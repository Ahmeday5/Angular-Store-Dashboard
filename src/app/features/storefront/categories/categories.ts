import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { map } from 'rxjs';
import { ProductsService } from '@domain/catalog/products.service';
import { loadable } from '@core/http/loadable';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { summarizeCategories } from '@domain/catalog/catalog-selections';
import { CategoryTile } from '../components/category-tile/category-tile';

@Component({
  selector: 'app-categories',
  imports: [CategoryTile, ErrorState, PageHeader, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './categories.html',
})
export class Categories {
  private readonly catalog = inject(ProductsService);

  protected readonly categories = loadable(signal(null), () =>
    this.catalog.getAllProducts().pipe(map(summarizeCategories)),
  );
}
