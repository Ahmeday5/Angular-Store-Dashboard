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
import { ProductsService } from '../../../../core/services/products.service';
import { loadable } from '../../../../core/utils/loadable';
import { ErrorState } from '../../../../shared/components/error-state/error-state';
import { Price } from '../../../../shared/components/price/price';
import { Rating } from '../../../../shared/components/rating/rating';
import { Skeleton } from '../../../../shared/components/skeleton/skeleton';
import { ImageFallback } from '../../../../shared/directives/image-fallback';
import { StockBadge } from '../../components/stock-badge/stock-badge';

/** Side panel that opens as soon as it is rendered. Remove it when `closed` fires. */
@Component({
  selector: 'app-product-preview',
  imports: [ErrorState, ImageFallback, Price, Rating, RouterLink, Skeleton, StockBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-preview.html',
  styleUrl: './product-preview.scss',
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
}
