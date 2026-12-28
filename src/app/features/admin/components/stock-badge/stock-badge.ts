import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { StockLevel, stockLevel } from '@domain/catalog/stock';

const DISPLAY: Record<StockLevel, { icon: string; tone: string }> = {
  healthy: {
    icon: 'bi-check-circle-fill',
    tone: 'bg-success-subtle text-success-emphasis',
  },
  low: {
    icon: 'bi-exclamation-triangle-fill',
    tone: 'bg-warning-subtle text-warning-emphasis',
  },
  out: {
    icon: 'bi-x-circle-fill',
    tone: 'bg-danger-subtle text-danger-emphasis',
  },
};

@Component({
  selector: 'app-stock-badge',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './stock-badge.html',
})
export class StockBadge {
  readonly stock = input.required<number>();

  protected readonly level = computed(() => stockLevel(this.stock()));
  protected readonly display = computed(() => DISPLAY[this.level()]);
}
