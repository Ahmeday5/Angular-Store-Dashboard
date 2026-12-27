import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RatingBand } from '../../catalog-stats';

@Component({
  selector: 'app-rating-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'card' },
  template: `
    <div class="card-body p-4">
      <h2 class="h5 mb-1">Ratings</h2>
      <p class="small text-secondary mb-3">Products by average star rating</p>
      <ul class="chart list-unstyled mb-0">
        @for (band of bands(); track band.label) {
          <li class="column">
            <span class="plot">
              <span class="small fw-semibold tabular">{{ band.count }}</span>
              <span class="bar" [style.height.%]="(band.count / largest()) * 80"></span>
            </span>
            <span class="axis small text-secondary tabular pt-2">
              {{ band.label }}<span class="visually-hidden"> stars</span>
            </span>
          </li>
        }
      </ul>
    </div>
  `,
  styles: `
    .chart {
      display: flex;
    }

    .column {
      flex: 1;
      text-align: center;
    }

    .plot {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-end;
      gap: 0.25rem;
      height: 9rem;
      border-bottom: 1px solid var(--bs-border-color);
    }

    .bar {
      width: 1.5rem;
      border-radius: 4px 4px 0 0;
      background: var(--app-chart);
    }

    .axis {
      display: block;
    }
  `,
})
export class RatingChart {
  readonly bands = input.required<readonly RatingBand[]>();

  protected readonly largest = computed(() =>
    Math.max(1, ...this.bands().map((band) => band.count)),
  );
}
