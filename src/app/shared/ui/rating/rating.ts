import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { NumberPipe } from '@core/i18n/format.pipes';

@Component({
  selector: 'app-rating',
  imports: [NumberPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './rating.html',
})
export class Rating {
  readonly value = input.required<number>();

  protected readonly stars = computed(() =>
    [1, 2, 3, 4, 5].map((star) => {
      if (this.value() >= star - 0.25) return 'bi-star-fill';
      return this.value() >= star - 0.75 ? 'bi-star-half' : 'bi-star';
    }),
  );
}
