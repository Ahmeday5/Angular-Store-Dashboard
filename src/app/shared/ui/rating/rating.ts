import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-rating',
  imports: [DecimalPipe],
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
