import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { PercentagePipe } from '@core/i18n/format.pipes';
import { ProductSummary } from '@domain/catalog/product.model';
import { ImageFallback } from '@shared/directives/image-fallback';
import { Reveal } from '@shared/motion/reveal';

@Component({
  selector: 'app-home-promos',
  imports: [ImageFallback, PercentagePipe, Reveal, RouterLink, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block' },
  templateUrl: './home-promos.html',
  styleUrl: './home-promos.scss',
})
export class HomePromos {
  readonly deal = input<ProductSummary>();
  readonly fragrance = input<ProductSummary>();
}
