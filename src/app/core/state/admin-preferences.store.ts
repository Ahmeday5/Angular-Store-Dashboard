import { effect, Injectable, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'halden.admin';

interface Preferences {
  theme: Theme;
  sidebarCollapsed: boolean;
}

/** Admin display settings, remembered in this browser. */
@Injectable({ providedIn: 'root' })
export class AdminPreferences {
  private readonly saved = readPreferences();

  readonly theme = signal<Theme>(this.saved.theme);
  readonly sidebarCollapsed = signal(this.saved.sidebarCollapsed);

  constructor() {
    effect(() => {
      const preferences: Preferences = {
        theme: this.theme(),
        sidebarCollapsed: this.sidebarCollapsed(),
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
      } catch {
        // Storage is blocked: the settings still apply until the page closes.
      }
    });
  }

  toggleTheme(): void {
    this.theme.update((theme) => (theme === 'dark' ? 'light' : 'dark'));
  }

  toggleSidebar(): void {
    this.sidebarCollapsed.update((collapsed) => !collapsed);
  }
}

function readPreferences(): Preferences {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? '{}',
    ) as Partial<Preferences> | null;
    return {
      theme: saved?.theme === 'dark' ? 'dark' : 'light',
      sidebarCollapsed: saved?.sidebarCollapsed === true,
    };
  } catch {
    return { theme: 'light', sidebarCollapsed: false };
  }
}
