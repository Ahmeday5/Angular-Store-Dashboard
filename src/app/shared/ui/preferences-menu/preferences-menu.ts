import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Language } from '@core/i18n/language';
import { LanguageStore } from '@core/i18n/language.store';
import { DEFAULT_BRAND } from '@core/theme/brand-color';
import { Theme, ThemeStore } from '@core/theme/theme.store';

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
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './preferences-menu.html',
  styleUrl: './preferences-menu.scss',
})
export class PreferencesMenu {
  protected readonly language = inject(LanguageStore);
  protected readonly theme = inject(ThemeStore);

  protected readonly defaultBrand = DEFAULT_BRAND;
  protected readonly brands = BRANDS;
  /** Each language is named in itself, so it can be found from the other one. */
  protected readonly languages: readonly { value: Language; label: string }[] = [
    { value: 'en', label: 'English' },
    { value: 'ar', label: 'العربية' },
  ];
  protected readonly themes: readonly { value: Theme; icon: string }[] = [
    { value: 'light', icon: 'bi-sun' },
    { value: 'dark', icon: 'bi-moon' },
  ];
}
