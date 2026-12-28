import { computed, inject, Injectable } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { LanguageStore } from './language.store';

export type DateStyle = 'day' | 'date' | 'dateTime';

const DATE_STYLES: Record<DateStyle, Intl.DateTimeFormatOptions> = {
  day: { month: 'short', day: 'numeric' },
  date: { year: 'numeric', month: 'short', day: 'numeric' },
  dateTime: {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  },
};

/** `$1,234.50` in both languages: Arabic formatting would spell it `US$`. */
const MONEY_LOCALE = 'en-US';
const MONEY: Intl.NumberFormatOptions = { style: 'currency', currency: 'USD' };

/** Numbers, money, dates and plurals in the current language. */
@Injectable({ providedIn: 'root' })
export class Formatter {
  private readonly language = inject(LanguageStore);
  private readonly transloco = inject(TranslocoService);

  /** Creating Intl formatters is slow, so there is one set per language. */
  private readonly formats = computed(() => {
    const locale = this.language.locale();
    return {
      money: new Intl.NumberFormat(MONEY_LOCALE, MONEY),
      compactMoney: new Intl.NumberFormat(MONEY_LOCALE, {
        ...MONEY,
        notation: 'compact',
        maximumFractionDigits: 1,
      }),
      decimals: [0, 1, 2].map(
        (digits) =>
          new Intl.NumberFormat(locale, {
            minimumFractionDigits: digits,
            maximumFractionDigits: digits,
          }),
      ),
      percent: new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }),
      signedPercent: new Intl.NumberFormat(locale, {
        style: 'percent',
        maximumFractionDigits: 1,
        signDisplay: 'exceptZero',
      }),
      dates: {
        day: new Intl.DateTimeFormat(locale, DATE_STYLES.day),
        date: new Intl.DateTimeFormat(locale, DATE_STYLES.date),
        dateTime: new Intl.DateTimeFormat(locale, DATE_STYLES.dateTime),
      },
      plural: new Intl.PluralRules(locale),
    };
  });

  money(amount: number): string {
    return this.formats().money.format(amount);
  }

  compactMoney(amount: number): string {
    return this.formats().compactMoney.format(amount);
  }

  number(value: number, digits: 0 | 1 | 2 = 0): string {
    return this.formats().decimals[digits].format(value);
  }

  /** `value` is out of 100. */
  percent(value: number): string {
    return this.formats().percent.format(value / 100);
  }

  /** `ratio` of 0.1 gives `+10%`. */
  change(ratio: number): string {
    return this.formats().signedPercent.format(ratio);
  }

  date(value: string | Date, style: DateStyle = 'date'): string {
    return this.formats().dates[style].format(new Date(value));
  }

  /** `key` holds one translation per plural form, e.g. `count.items`. */
  plural(key: string, count: number): string {
    const form = this.formats().plural.select(count);
    return this.transloco.translate(`${key}.${form}`, { count: this.number(count) });
  }
}
