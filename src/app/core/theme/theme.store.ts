import { inject, Injectable, signal } from '@angular/core';
import { ViewTransitions } from '@core/motion/view-transitions';
import { readItem, writeItem } from '@core/storage/browser-storage';
import { DEFAULT_BRAND, isHexColor, readableBrand, toRgb } from './brand-color';

export type Theme = 'light' | 'dark';

/**
 * Light or dark, and the brand color. `public/boot.js` applies the saved values before the first
 * paint, so this store starts from what is already on the page.
 */
@Injectable({ providedIn: 'root' })
export class ThemeStore {
  private readonly transitions = inject(ViewTransitions);
  private readonly root = document.documentElement;
  private readonly mode = signal<Theme>(this.root.dataset['bsTheme'] === 'dark' ? 'dark' : 'light');
  private readonly brandColor = signal(savedBrand());

  readonly theme = this.mode.asReadonly();
  readonly brand = this.brandColor.asReadonly();

  use(theme: Theme, origin?: Element): void {
    if (theme === this.mode()) return;
    writeItem('halden.theme', theme);
    this.transitions.run(() => {
      this.root.dataset['bsTheme'] = theme;
      this.mode.set(theme);
    }, origin);
  }

  toggle(origin?: Element): void {
    this.use(this.mode() === 'dark' ? 'light' : 'dark', origin);
  }

  /** Any color works: it is darkened if white text on it would be hard to read. */
  setBrand(color: string): void {
    const brand = readableBrand(color);
    writeItem('halden.brand', brand === DEFAULT_BRAND ? null : brand);
    this.root.style.setProperty('--app-brand', brand);
    this.root.style.setProperty('--app-brand-rgb', toRgb(brand).join(', '));
    this.brandColor.set(brand);
  }
}

function savedBrand(): string {
  const saved = readItem('halden.brand');
  return isHexColor(saved) ? saved : DEFAULT_BRAND;
}
