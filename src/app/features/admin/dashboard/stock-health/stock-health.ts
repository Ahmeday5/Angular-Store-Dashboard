import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { NumberPipe } from '@core/i18n/format.pipes';
import { StockLevel } from '@domain/catalog/stock';

const LEVELS: readonly { level: StockLevel; tone: string; icon: string }[] = [
  { level: 'healthy', tone: 'success', icon: 'bi-check-circle-fill' },
  { level: 'low', tone: 'warning', icon: 'bi-exclamation-triangle-fill' },
  { level: 'out', tone: 'danger', icon: 'bi-x-circle-fill' },
];

@Component({
  selector: 'app-stock-health',
  imports: [NumberPipe, RouterLink, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'card h-100' },
  templateUrl: './stock-health.html',
  styleUrl: './stock-health.scss',
})
export class StockHealth {
  readonly levels = input.required<Record<StockLevel, number>>();

  protected readonly segments = computed(() =>
    LEVELS.map((item) => ({ ...item, count: this.levels()[item.level] })),
  );
}
