import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductSummary } from '@domain/catalog/product.model';
import { ImageFallback } from '@shared/directives/image-fallback';

@Component({
  selector: 'app-home-promos',
  imports: [DecimalPipe, ImageFallback, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block' },
  templateUrl: './home-promos.html',
  styleUrl: './home-promos.scss',
})
export class HomePromos {
  readonly deal = input<ProductSummary>();
  readonly fragrance = input<ProductSummary>();
}
