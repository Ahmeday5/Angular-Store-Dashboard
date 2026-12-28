import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { NumberPipe } from '@core/i18n/format.pipes';
import { CategoryStats } from '@domain/catalog/catalog-stats';
import { TermPipe } from '@shared/catalog/term.pipe';

const SHOWN = 6;

@Component({
  selector: 'app-category-chart',
  imports: [NumberPipe, RouterLink, TermPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'card h-100' },
  templateUrl: './category-chart.html',
  styleUrl: './category-chart.scss',
})
export class CategoryChart {
  /** Most products first. */
  readonly categories = input.required<readonly CategoryStats[]>();

  protected readonly shown = computed(() => this.categories().slice(0, SHOWN));
  protected readonly largest = computed(() => this.categories()[0]?.products ?? 1);
}
