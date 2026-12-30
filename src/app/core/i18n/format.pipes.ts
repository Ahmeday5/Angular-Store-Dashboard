import { inject, Pipe, PipeTransform } from '@angular/core';
import { CurrencyStore, LOCAL_PRICES } from './currency.store';
import { DateStyle, Formatter } from './formatter';

// These pipes are impure because their output also depends on the current language. Every
// component is OnPush, so they still run only when a view changes.

/** Takes dollars. In the storefront they are shown in the visitor's currency. */
@Pipe({ name: 'money', pure: false })
export class MoneyPipe implements PipeTransform {
  private readonly format = inject(Formatter);
  private readonly currency = inject(CurrencyStore);
  private readonly local = inject(LOCAL_PRICES, { optional: true }) ?? false;

  transform(amount: number): string {
    return this.local && this.currency.currency() !== 'USD'
      ? this.currency.write(amount)
      : this.format.money(amount);
  }
}

@Pipe({ name: 'num', pure: false })
export class NumberPipe implements PipeTransform {
  private readonly format = inject(Formatter);

  transform(value: number, digits: 0 | 1 | 2 = 0): string {
    return this.format.number(value, digits);
  }
}

/** Takes a value out of 100. */
@Pipe({ name: 'percentage', pure: false })
export class PercentagePipe implements PipeTransform {
  private readonly format = inject(Formatter);

  transform(value: number): string {
    return this.format.percent(value);
  }
}

@Pipe({ name: 'day', pure: false })
export class DayPipe implements PipeTransform {
  private readonly format = inject(Formatter);

  transform(value: string | Date, style: DateStyle = 'date'): string {
    return this.format.date(value, style);
  }
}

@Pipe({ name: 'plural', pure: false })
export class PluralPipe implements PipeTransform {
  private readonly format = inject(Formatter);

  /** `'count.items' | plural: 3` gives `3 items`. */
  transform(key: string, count: number): string {
    return this.format.plural(key, count);
  }
}
