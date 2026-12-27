import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-rating',
  imports: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="d-inline-flex align-items-center gap-1 small">
      <span class="text-warning lh-1" aria-hidden="true">
        @for (icon of stars(); track $index) {
          <i class="bi {{ icon }}"></i>
        }
      </span>
      <span class="visually-hidden">Rated </span>
      <span class="text-secondary tabular">{{ value() | number: '1.1-1' }}</span>
      <span class="visually-hidden"> out of 5</span>
    </span>
  `,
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
