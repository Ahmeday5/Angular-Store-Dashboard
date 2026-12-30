import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { loadable } from '@core/http/loadable';
import { PluralPipe } from '@core/i18n/format.pipes';
import { ProductsService } from '@domain/catalog/products.service';
import { Price } from '@shared/catalog/price/price';
import { ImageFallback } from '@shared/directives/image-fallback';
import { Drawer } from '@shared/ui/drawer/drawer';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { Rating } from '@shared/ui/rating/rating';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { StockBadge } from '../../components/stock-badge/stock-badge';

/** Side panel that opens as soon as it is rendered. Remove it when `closed` fires. */
@Component({
  selector: 'app-product-preview',
  imports: [
    Drawer,
    ErrorState,
    ImageFallback,
    PluralPipe,
    Price,
    Rating,
    RouterLink,
    Skeleton,
    StockBadge,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-preview.html',
})
export class ProductPreview {
  private readonly catalog = inject(ProductsService);

  readonly productId = input.required<number>();
  readonly closed = output<void>();

  protected readonly product = loadable(this.productId, (id) => this.catalog.getProduct(id));
}
