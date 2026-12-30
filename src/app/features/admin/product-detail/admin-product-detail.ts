import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  numberAttribute,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { ConfirmService } from '@core/feedback/confirm.service';
import { ToastService } from '@core/feedback/toast.service';
import { messageKeyOf } from '@core/http/api-error';
import { loadable } from '@core/http/loadable';
import { DayPipe, NumberPipe, PercentagePipe } from '@core/i18n/format.pipes';
import { PageMetadata } from '@core/seo/page-metadata.service';
import { ProductSummary } from '@domain/catalog/product.model';
import { ProductsService } from '@domain/catalog/products.service';
import { Price } from '@shared/catalog/price/price';
import { ProductGallery } from '@shared/catalog/product-gallery/product-gallery';
import { TermPipe } from '@shared/catalog/term.pipe';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Rating } from '@shared/ui/rating/rating';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { StockBadge } from '../components/stock-badge/stock-badge';

@Component({
  selector: 'app-admin-product-detail',
  imports: [
    DayPipe,
    EmptyState,
    ErrorState,
    NumberPipe,
    PageHeader,
    PercentagePipe,
    Price,
    ProductGallery,
    Rating,
    RouterLink,
    Skeleton,
    StockBadge,
    TermPipe,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-product-detail.html',
})
export class AdminProductDetail {
  private readonly catalog = inject(ProductsService);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  /** Bound from the route. */
  readonly id = input.required({ transform: numberAttribute });

  protected readonly product = loadable(this.id, (id) => this.catalog.getProduct(id));

  constructor() {
    const metadata = inject(PageMetadata);
    effect(() => {
      const state = this.product.state();
      if (state.status === 'ready') metadata.set(state.data);
    });
  }

  protected async delete({ id, title }: ProductSummary): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: this.transloco.translate('admin.product.deleteTitle'),
      message: this.transloco.translate('admin.product.deleteBody', { title }),
      confirmLabel: this.transloco.translate('admin.product.delete'),
      destructive: true,
    });
    if (!confirmed) return;
    this.catalog.delete(id).subscribe({
      next: () => {
        this.toasts.show(this.transloco.translate('admin.product.deleted', { title }));
        void this.router.navigate(['/admin/products'], { queryParamsHandling: 'preserve' });
      },
      error: (error: unknown) =>
        this.toasts.show(this.transloco.translate(messageKeyOf(error)), 'danger'),
    });
  }
}
