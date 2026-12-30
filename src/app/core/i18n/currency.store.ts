import { computed, inject, Injectable, InjectionToken, signal } from '@angular/core';
import { parseJson, readItem, writeItem } from '@core/storage/browser-storage';
import { LanguageStore } from './language.store';

export const CURRENCIES = ['USD', 'EGP', 'SAR', 'AED', 'EUR'] as const;
export type Currency = (typeof CURRENCIES)[number];
type Rates = Partial<Record<string, number>>;

/**
 * True where prices follow the visitor's currency. Orders and the admin area always show
 * dollars, because that is what was charged.
 */
export const LOCAL_PRICES = new InjectionToken<boolean>('LOCAL_PRICES');

/** The currency prices are shown in. Everything is sold in US dollars, so it is only a guide. */
@Injectable({ providedIn: 'root' })
export class CurrencyStore {
  private readonly language = inject(LanguageStore);
  private readonly chosen = signal<Currency>(savedCurrency());
  private readonly rates = signal<Rates>(savedRates());

  /** Dollars until the rates have arrived, and when they do not. */
  readonly currency = computed<Currency>(() =>
    this.rates()[this.chosen()] ? this.chosen() : 'USD',
  );
  private readonly rate = computed(() => this.rates()[this.currency()] ?? 1);

  private readonly format = computed(
    () =>
      new Intl.NumberFormat(this.language.locale(), {
        style: 'currency',
        currency: this.currency(),
      }),
  );

  use(currency: Currency): void {
    writeItem('halden.currency', currency === 'USD' ? null : currency);
    this.chosen.set(currency);
  }

  /** How much of each currency one US dollar buys. */
  setRates(rates: Record<string, number>): void {
    writeItem('halden.rates', JSON.stringify(rates));
    this.rates.set(rates);
  }

  fromDollars(amount: number): number {
    return amount * this.rate();
  }

  toDollars(amount: number): number {
    return amount / this.rate();
  }

  /** Takes dollars. */
  write(amount: number): string {
    return this.format().format(this.fromDollars(amount));
  }
}

/**
 * The rates of the last visit. Without them prices start in dollars and then change, and an
 * amount typed in between would be taken as dollars.
 */
function savedRates(): Rates {
  const saved = parseJson(readItem('halden.rates'));
  if (typeof saved !== 'object' || saved === null) return {};
  return Object.fromEntries(
    Object.entries(saved).filter(([, rate]) => typeof rate === 'number' && rate > 0),
  );
}

function savedCurrency(): Currency {
  const saved = readItem('halden.currency');
  return CURRENCIES.find((currency) => currency === saved) ?? 'USD';
}
