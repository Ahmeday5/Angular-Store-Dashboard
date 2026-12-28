import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RatingBand } from '@domain/catalog/catalog-stats';

@Component({
  selector: 'app-rating-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'card' },
  templateUrl: './rating-chart.html',
  styleUrl: './rating-chart.scss',
})
export class RatingChart {
  readonly bands = input.required<readonly RatingBand[]>();

  protected readonly largest = computed(() =>
    Math.max(1, ...this.bands().map((band) => band.count)),
  );
}
