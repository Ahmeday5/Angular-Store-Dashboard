import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductSummary } from '@domain/catalog/product.model';
import { ImageFallback } from '@shared/directives/image-fallback';

export interface ProductListItem {
  product: ProductSummary;
  note: string;
}

@Component({
  selector: 'app-product-list-card',
  imports: [CurrencyPipe, ImageFallback, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'card h-100' },
  templateUrl: './product-list-card.html',
  styleUrl: './product-list-card.scss',
})
export class ProductListCard {
  readonly heading = input.required<string>();
  readonly summary = input.required<string>();
  readonly items = input.required<readonly ProductListItem[]>();
}
