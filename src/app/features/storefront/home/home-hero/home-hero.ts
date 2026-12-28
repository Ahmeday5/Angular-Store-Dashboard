import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { MoneyPipe } from '@core/i18n/format.pipes';
import { ProductSummary } from '@domain/catalog/product.model';
import { ImageFallback } from '@shared/directives/image-fallback';
import { PointerDepth } from '@shared/motion/pointer-depth';

@Component({
  selector: 'app-home-hero',
  imports: [ImageFallback, MoneyPipe, PointerDepth, RouterLink, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home-hero.html',
  styleUrl: './home-hero.scss',
})
export class HomeHero {
  /** Up to three products. Tiles stay blank until they load. */
  readonly products = input.required<readonly ProductSummary[]>();
  readonly opened = output<{ product: ProductSummary; photo: HTMLImageElement }>();

  protected readonly tiles = [0, 1, 2];
}
