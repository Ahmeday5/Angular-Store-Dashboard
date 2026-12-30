import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { toDateText } from '@core/dates/date-text';
import { PluralPipe } from '@core/i18n/format.pipes';
import { DateRange, toRange } from '@domain/orders/sales-report';

/** The last few days, or any dates the visitor picks. */
@Component({
  selector: 'app-period-picker',
  imports: [PluralPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './period-picker.html',
  styleUrl: './period-picker.scss',
})
export class PeriodPicker {
  readonly periods = input.required<readonly number[]>();
  /** The number of days, or null for dates of its own. */
  readonly period = input.required<number | null>();
  /** The dates on screen. */
  readonly range = input.required<DateRange>();

  readonly periodPicked = output<number>();
  readonly rangePicked = output<DateRange>();

  protected readonly today = toDateText(new Date());
  protected readonly custom = linkedSignal(() => this.period() === null);
  protected readonly from = linkedSignal(() => this.range().from);
  protected readonly to = linkedSignal(() => this.range().to);
  protected readonly valid = computed(() => toRange(this.from(), this.to()) !== null);

  protected pick(days: number): void {
    this.custom.set(false);
    this.periodPicked.emit(days);
  }

  /** Waits until both dates make sense together. */
  protected change(): void {
    const range = toRange(this.from(), this.to());
    if (range) this.rangePicked.emit(range);
  }
}
