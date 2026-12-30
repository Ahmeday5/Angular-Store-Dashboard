import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { loadable } from '@core/http/loadable';
import { PluralPipe } from '@core/i18n/format.pipes';
import { AdminOrdersService } from '@domain/orders/admin-orders.service';
import { lastDays } from '@domain/orders/sales-report';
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
  private readonly orders = inject(AdminOrdersService);
  private readonly report = loadable(
    this.orders.version,
    () => this.orders.report(lastDays(DAYS)),
    { keepPrevious: true },
  );

  protected readonly sales = computed(() => {
    const state = this.report.state();
    if (state.status !== 'ready') return null;
    const { days } = state.data;
    const best = Math.max(1, ...days.map(({ revenue }) => revenue));
    return {
      today: days[DAYS - 1],
      bars: days.map(({ date, revenue }) => ({ day: date.getTime(), share: revenue / best })),
    };
  });
}
