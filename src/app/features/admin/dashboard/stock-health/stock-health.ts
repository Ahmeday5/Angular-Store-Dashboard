import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StockLevel } from '@domain/catalog/stock';

const LEVELS: readonly { level: StockLevel; label: string; tone: string; icon: string }[] = [
  { level: 'healthy', label: 'More than 10 units', tone: 'success', icon: 'bi-check-circle-fill' },
  { level: 'low', label: '1 to 10 units', tone: 'warning', icon: 'bi-exclamation-triangle-fill' },
  { level: 'out', label: 'Out of stock', tone: 'danger', icon: 'bi-x-circle-fill' },
];

@Component({
  selector: 'app-stock-health',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'card' },
  templateUrl: './stock-health.html',
  styleUrl: './stock-health.scss',
})
export class StockHealth {
  readonly levels = input.required<Record<StockLevel, number>>();

  protected readonly segments = computed(() =>
    LEVELS.map((item) => ({ ...item, count: this.levels()[item.level] })),
  );
}
