import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { MoneyPipe, PluralPipe } from '@core/i18n/format.pipes';
import { ProductSales } from '@domain/orders/sales-report';
import { ImageFallback } from '@shared/directives/image-fallback';

@Component({
  selector: 'app-best-sellers',
  imports: [ImageFallback, MoneyPipe, PluralPipe, RouterLink, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'card h-100' },
  templateUrl: './best-sellers.html',
  styleUrl: './best-sellers.scss',
})
export class BestSellers {
  /** Highest revenue first. */
  readonly products = input.required<readonly ProductSales[]>();

  protected readonly highest = computed(() => this.products()[0]?.revenue ?? 1);
}
