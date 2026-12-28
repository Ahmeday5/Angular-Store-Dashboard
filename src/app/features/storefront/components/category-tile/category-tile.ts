import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ImageFallback } from '@shared/directives/image-fallback';
import { CategoryNamePipe } from '@shared/catalog/category-name.pipe';
import { CategorySummary } from '@domain/catalog/catalog-selections';

@Component({
  selector: 'app-category-tile',
  imports: [CategoryNamePipe, ImageFallback, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block h-100' },
  templateUrl: './category-tile.html',
})
export class CategoryTile {
  readonly category = input.required<CategorySummary>();
}
