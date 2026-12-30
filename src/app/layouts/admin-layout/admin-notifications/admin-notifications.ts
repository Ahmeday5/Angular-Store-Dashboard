import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { loadable } from '@core/http/loadable';
import { NumberPipe, PluralPipe } from '@core/i18n/format.pipes';
import { ProductsService } from '@domain/catalog/products.service';
import { stockLevel } from '@domain/catalog/stock';
import { ImageFallback } from '@shared/directives/image-fallback';

const LISTED = 5;

/** Stock alerts worked out from the live catalogue. */
@Component({
  selector: 'app-admin-notifications',
  imports: [ImageFallback, NumberPipe, PluralPipe, RouterLink, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-notifications.html',
  styleUrl: './admin-notifications.scss',
})
export class AdminNotifications {
  private readonly catalog = inject(ProductsService);
  protected readonly products = loadable(
    this.catalog.version,
    () => this.catalog.getAllProducts(),
    { keepPrevious: true },
  );

  protected readonly alerts = computed(() => {
    const state = this.products.state();
    return state.status === 'ready'
      ? state.data
          .filter((product) => stockLevel(product.stock) !== 'healthy')
          .sort((a, b) => a.stock - b.stock)
      : [];
  });
  protected readonly listed = computed(() => this.alerts().slice(0, LISTED));
}
