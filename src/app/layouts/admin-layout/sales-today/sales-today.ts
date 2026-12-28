import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { PluralPipe } from '@core/i18n/format.pipes';
import { AdminOrdersStore } from '@domain/orders/admin-orders.store';
import { salesReport } from '@domain/orders/sales-report';
import { AnimatedNumber } from '@shared/ui/animated-number/animated-number';

const DAYS = 7;

/** Today's sales next to the days before, at the foot of the sidebar. */
@Component({
  selector: 'app-sales-today',
  imports: [AnimatedNumber, PluralPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sales-today.html',
  styleUrl: './sales-today.scss',
  host: { class: 'd-block' },
})
export class SalesToday {
  private readonly orders = inject(AdminOrdersStore);

  protected readonly sales = computed(() => {
    const state = this.orders.state();
    if (state.status !== 'ready') return null;
    const { days } = salesReport(state.data, DAYS);
    const best = Math.max(1, ...days.map(({ revenue }) => revenue));
    return {
      today: days[DAYS - 1],
      bars: days.map(({ date, revenue }) => ({ day: date.getTime(), share: revenue / best })),
    };
  });
}
