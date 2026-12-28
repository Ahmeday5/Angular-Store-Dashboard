import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CategorySummary } from '@domain/catalog/catalog-selections';
import { TermPipe } from '@shared/catalog/term.pipe';
import { ImageFallback } from '@shared/directives/image-fallback';

/** Every category in one moving line. It stops under the pointer and while a link has focus. */
@Component({
  selector: 'app-category-ribbon',
  imports: [ImageFallback, RouterLink, TermPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './category-ribbon.html',
  styleUrl: './category-ribbon.scss',
  host: { class: 'd-block' },
})
export class CategoryRibbon {
  readonly categories = input.required<readonly CategorySummary[]>();
}
