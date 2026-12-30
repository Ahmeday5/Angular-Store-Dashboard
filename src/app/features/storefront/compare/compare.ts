import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { catchError, forkJoin, map, of } from 'rxjs';
import { loadable } from '@core/http/loadable';
import { NumberPipe } from '@core/i18n/format.pipes';
import { CompareStore } from '@domain/catalog/compare.store';
import { Product } from '@domain/catalog/product.model';
import { ProductsService } from '@domain/catalog/products.service';
import { Price } from '@shared/catalog/price/price';
import { TermPipe } from '@shared/catalog/term.pipe';
import { ImageFallback } from '@shared/directives/image-fallback';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Rating } from '@shared/ui/rating/rating';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { ShopActions } from '../shop-actions';

@Component({
  selector: 'app-compare',
  imports: [
    EmptyState,
    ErrorState,
    ImageFallback,
    NumberPipe,
    PageHeader,
    Price,
    Rating,
    RouterLink,
    Skeleton,
    TermPipe,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './compare.html',
  styleUrl: './compare.scss',
})
export class Compare {
  private readonly catalog = inject(ProductsService);
  protected readonly compare = inject(CompareStore);
  protected readonly actions = inject(ShopActions);

  protected readonly products = loadable(
    this.compare.ids,
    (ids) => {
      if (ids.length === 0) return of([]);
      // A product deleted since it was picked is left out.
      const requests = ids.map((id) =>
        this.catalog.getProduct(id).pipe(catchError(() => of(null))),
      );
      return forkJoin(requests).pipe(
        map((products) => products.filter((product): product is Product => product !== null)),
      );
    },
    { keepPrevious: true },
  );
}
