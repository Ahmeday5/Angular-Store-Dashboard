import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { NumberPipe } from '@core/i18n/format.pipes';
import { RatingBand } from '@domain/catalog/catalog-stats';

@Component({
  selector: 'app-rating-chart',
  imports: [NumberPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'card h-100' },
  templateUrl: './rating-chart.html',
  styleUrl: './rating-chart.scss',
})
export class RatingChart {
  readonly bands = input.required<readonly RatingBand[]>();

  protected readonly largest = computed(() =>
    Math.max(1, ...this.bands().map((band) => band.count)),
  );
}
