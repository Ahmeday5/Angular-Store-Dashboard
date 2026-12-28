import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Formatter } from '@core/i18n/formatter';
import { AnimatedNumber } from '@shared/ui/animated-number/animated-number';

/** One headline figure, with its change since the previous period or a short note. */
@Component({
  selector: 'app-kpi-card',
  imports: [AnimatedNumber, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'card h-100' },
  templateUrl: './kpi-card.html',
  styleUrl: './kpi-card.scss',
})
export class KpiCard {
  private readonly format = inject(Formatter);

  readonly label = input.required<string>();
  readonly icon = input.required<string>();
  readonly value = input.required<number>();
  readonly kind = input<'number' | 'money'>('number');
  /** `0.1` for 10% more than before, or null when there is nothing to compare with. */
  readonly change = input<number | null>(null);
  /** Shown instead of the change. */
  readonly note = input<string>();

  protected readonly rising = computed(() => (this.change() ?? 0) >= 0);
  protected readonly changeText = computed(() => this.format.change(this.change() ?? 0));
}
