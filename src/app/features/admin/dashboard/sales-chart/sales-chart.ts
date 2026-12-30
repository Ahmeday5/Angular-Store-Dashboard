import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { DayPipe, MoneyPipe, PluralPipe } from '@core/i18n/format.pipes';
import { Formatter } from '@core/i18n/formatter';
import { tween } from '@core/motion/tween';
import { SalesDay } from '@domain/orders/sales-report';
import { niceMax, resample, smoothPath } from './chart-math';

const STEPS = 4;
const DATE_LABELS = 6;
const DURATION = 900;

interface Drawing {
  current: number[];
  previous: number[];
  max: number;
}

/** Revenue per day against the previous period. A new period morphs out of the old one. */
@Component({
  selector: 'app-sales-chart',
  imports: [DayPipe, MoneyPipe, PluralPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sales-chart.html',
  styleUrl: './sales-chart.scss',
  host: { class: 'd-block' },
})
export class SalesChart {
  private readonly format = inject(Formatter);

  /** Oldest first. */
  readonly days = input.required<readonly SalesDay[]>();
  /** As many days as `days`. */
  readonly previousDays = input.required<readonly SalesDay[]>();

  private readonly target = computed((): Drawing => {
    const current = this.days().map((day) => day.revenue);
    const previous = this.previousDays().map((day) => day.revenue);
    return { current, previous, max: niceMax(Math.max(0, ...current, ...previous), STEPS) };
  });
  /** What is on screen, partway between two targets while it moves. */
  private readonly drawing = signal<Drawing>({ current: [], previous: [], max: STEPS });

  protected readonly line = computed(() => this.path(this.drawing().current));
  protected readonly area = computed(() => this.line() && `${this.line()}L100 100L0 100Z`);
  protected readonly previousLine = computed(() => this.path(this.drawing().previous));

  protected readonly gridLines = computed(() => {
    const { max } = this.target();
    return Array.from({ length: STEPS + 1 }, (_, i) => ({
      top: (i / STEPS) * 100,
      label: this.format.compactMoney(max * (1 - i / STEPS)),
    }));
  });
  protected readonly dateLabels = computed(() => {
    const days = this.days();
    const count = Math.min(DATE_LABELS, days.length);
    return Array.from({ length: count }, (_, i) => {
      const index = Math.round((i / Math.max(1, count - 1)) * (days.length - 1));
      return { left: this.leftOf(index), date: days[index].date };
    });
  });

  /** The day under the pointer, or picked with the arrow keys. */
  protected readonly activeIndex = signal<number | null>(null);
  protected readonly active = computed(() => {
    const index = this.activeIndex();
    const day = index === null ? undefined : this.days()[index];
    if (index === null || !day) return null;
    const previous = this.previousDays()[index];
    const { max } = this.target();
    return {
      day,
      previous,
      left: this.leftOf(index),
      top: 100 - (day.revenue / max) * 100,
      previousTop: 100 - (previous.revenue / max) * 100,
    };
  });

  constructor() {
    effect((onCleanup) => {
      const to = this.target();
      const from = untracked(this.drawing);
      const start = {
        current: resample(from.current, to.current.length),
        previous: resample(from.previous, to.previous.length),
      };
      const blend = (a: number, b: number, progress: number) => a + (b - a) * progress;
      onCleanup(
        tween(DURATION, (progress) =>
          this.drawing.set({
            current: to.current.map((value, i) => blend(start.current[i], value, progress)),
            previous: to.previous.map((value, i) => blend(start.previous[i], value, progress)),
            max: blend(from.max, to.max, progress),
          }),
        ),
      );
    });
  }

  protected follow({ clientX, currentTarget }: PointerEvent): void {
    const { left, width } = (currentTarget as HTMLElement).getBoundingClientRect();
    this.select(Math.round(((clientX - left) / width) * (this.days().length - 1)));
  }

  protected onKeydown(event: KeyboardEvent): void {
    const last = this.days().length - 1;
    const index = this.activeIndex() ?? last;
    const target = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: last }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    this.select(target);
  }

  private select(index: number): void {
    this.activeIndex.set(Math.min(Math.max(0, index), this.days().length - 1));
  }

  /** The chart area is 100 by 100, stretched to fit. */
  private leftOf(index: number): number {
    return (index / Math.max(1, this.days().length - 1)) * 100;
  }

  private path(values: readonly number[]): string {
    const { max } = this.drawing();
    // One day alone is a flat line.
    const points = values.length === 1 ? [values[0], values[0]] : values;
    return smoothPath(
      points.map((value, i) => ({
        x: (i / (points.length - 1)) * 100,
        y: 100 - (value / max) * 100,
      })),
    );
  }
}
