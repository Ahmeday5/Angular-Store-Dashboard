import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductSummary } from '../../../../core/models/product.model';
import { ImageFallback } from '../../../../shared/directives/image-fallback';

@Component({
  selector: 'app-home-hero',
  imports: [CurrencyPipe, ImageFallback, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home-hero.html',
  styleUrl: './home-hero.scss',
})
export class HomeHero {
  /** Up to three products. Tiles stay blank until they load. */
  readonly products = input.required<readonly ProductSummary[]>();

  protected readonly tiles = [0, 1, 2];
}
