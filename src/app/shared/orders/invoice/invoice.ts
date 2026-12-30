import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { DayPipe, MoneyPipe, NumberPipe } from '@core/i18n/format.pipes';
import { Order } from '@domain/orders/order.model';
import { LanguageToggle } from '@shared/ui/language-toggle/language-toggle';
import { MoneySummary } from '../money-summary/money-summary';

/** An order on paper. Printing hides everything but the sheet. */
@Component({
  selector: 'app-invoice',
  imports: [DayPipe, LanguageToggle, MoneyPipe, MoneySummary, NumberPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './invoice.html',
  styleUrl: './invoice.scss',
})
export class Invoice {
  readonly order = input.required<Order>();

  protected readonly number = computed(() => this.order().id.replace('HLD-', 'INV-'));

  protected print(): void {
    window.print();
  }
}
