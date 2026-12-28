import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CategoryNamePipe } from '@shared/catalog/category-name.pipe';
import { CategoryStats } from '@domain/catalog/catalog-stats';

const SHOWN = 12;

@Component({
  selector: 'app-category-chart',
  imports: [CategoryNamePipe, RouterLink],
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
