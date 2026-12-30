import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { CURRENCIES, CurrencyStore, LOCAL_PRICES } from '@core/i18n/currency.store';
import { DayPipe } from '@core/i18n/format.pipes';
import { Language } from '@core/i18n/language';
import { LanguageStore } from '@core/i18n/language.store';
import { InstallStore } from '@core/pwa/install.store';
import { DEFAULT_BRAND } from '@core/theme/brand-color';
import { Theme, ThemeStore } from '@core/theme/theme.store';
import { ShopConfigStore } from '@domain/shop/shop-config.store';

const BRANDS = [
  { name: 'green', color: DEFAULT_BRAND },
  { name: 'ocean', color: '#0b5fa5' },
  { name: 'indigo', color: '#4338ca' },
  { name: 'plum', color: '#7e2a8a' },
  { name: 'burgundy', color: '#9f1239' },
  { name: 'rust', color: '#a8441a' },
];

/** Language, theme, and a live preview of the site in a visitor's own brand color. */
@Component({
  selector: 'app-preferences-menu',
  imports: [DayPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './preferences-menu.html',
  styleUrl: './preferences-menu.scss',
})
export class PreferencesMenu {
  protected readonly language = inject(LanguageStore);
  protected readonly theme = inject(ThemeStore);
  protected readonly currency = inject(CurrencyStore);
  protected readonly install = inject(InstallStore);
  protected readonly shop = inject(ShopConfigStore);
  /** Only the storefront has prices in other currencies. */
  protected readonly localPrices = inject(LOCAL_PRICES, { optional: true }) ?? false;

  protected readonly defaultBrand = DEFAULT_BRAND;
  protected readonly brands = BRANDS;
  /** Each language is named in itself, so it can be found from the other one. */
  protected readonly languages: readonly { value: Language; label: string }[] = [
    { value: 'en', label: 'English' },
    { value: 'ar', label: 'العربية' },
  ];
  protected readonly currencies = computed(() => {
    const names = new Intl.DisplayNames(this.language.locale(), { type: 'currency' });
    return CURRENCIES.map((value) => ({ value, name: names.of(value) }));
  });
  protected readonly themes: readonly { value: Theme; icon: string }[] = [
    { value: 'light', icon: 'bi-sun' },
    { value: 'dark', icon: 'bi-moon' },
  ];
}
