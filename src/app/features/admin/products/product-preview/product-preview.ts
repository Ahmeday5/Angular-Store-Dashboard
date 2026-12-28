import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { loadable } from '@core/http/loadable';
import { PluralPipe } from '@core/i18n/format.pipes';
import { ProductsService } from '@domain/catalog/products.service';
import { Price } from '@shared/catalog/price/price';
import { ImageFallback } from '@shared/directives/image-fallback';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { Rating } from '@shared/ui/rating/rating';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { StockBadge } from '../../components/stock-badge/stock-badge';

/** Side panel that opens as soon as it is rendered. Remove it when `closed` fires. */
@Component({
  selector: 'app-product-preview',
  imports: [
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
  styleUrl: './product-preview.scss',
  host: { '(click)': 'closeOnBackdrop($event)' },
})
export class ProductPreview {
  private readonly catalog = inject(ProductsService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  readonly productId = input.required<number>();
  readonly closed = output<void>();

  protected readonly product = loadable(this.productId, (id) => this.catalog.getProduct(id));

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  protected closeOnBackdrop(event: Event): void {
    const dialog = this.dialog().nativeElement;
    if (event.target === dialog) dialog.close();
  }
}
