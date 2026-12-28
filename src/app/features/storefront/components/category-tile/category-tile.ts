import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PluralPipe } from '@core/i18n/format.pipes';
import { CategorySummary } from '@domain/catalog/catalog-selections';
import { TermPipe } from '@shared/catalog/term.pipe';
import { ImageFallback } from '@shared/directives/image-fallback';

@Component({
  selector: 'app-category-tile',
  imports: [ImageFallback, PluralPipe, RouterLink, TermPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block h-100' },
  templateUrl: './category-tile.html',
  styleUrl: './category-tile.scss',
})
export class CategoryTile {
  readonly category = input.required<CategorySummary>();
}
