import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductsService } from '../../../core/services/products.service';
import { loadable } from '../../../core/utils/loadable';
import { stockLevel } from '../../../core/utils/stock';
import { ImageFallback } from '../../../shared/directives/image-fallback';

const LISTED = 5;

/** Stock alerts worked out from the live catalogue. */
@Component({
  selector: 'app-admin-notifications',
  imports: [ImageFallback, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-notifications.html',
  styles: `
    .thumb {
      width: 2.75rem;
    }

    .count {
      top: 0;
      right: -0.25rem;
      font-size: 0.625rem;
    }
  `,
})
export class AdminNotifications {
  private readonly catalog = inject(ProductsService);
  protected readonly products = loadable(signal(null), () => this.catalog.getAllProducts());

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
