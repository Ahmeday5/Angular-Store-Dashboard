import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { StockLevel, stockLevel } from '../../../../core/utils/stock';

const DISPLAY: Record<StockLevel, { label: string; icon: string; tone: string }> = {
  healthy: {
    label: 'In stock',
    icon: 'bi-check-circle-fill',
    tone: 'bg-success-subtle text-success-emphasis',
  },
  low: {
    label: 'Low',
    icon: 'bi-exclamation-triangle-fill',
    tone: 'bg-warning-subtle text-warning-emphasis',
  },
  out: {
    label: 'Out of stock',
    icon: 'bi-x-circle-fill',
    tone: 'bg-danger-subtle text-danger-emphasis',
  },
};

@Component({
  selector: 'app-stock-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="badge {{ display().tone }}">
      <i class="bi {{ display().icon }} me-1" aria-hidden="true"></i>{{ display().label }}
    </span>
  `,
})
export class StockBadge {
  readonly stock = input.required<number>();

  protected readonly display = computed(() => DISPLAY[stockLevel(this.stock())]);
}
