import { computed, inject, Injectable, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { ViewTransitions } from '@core/motion/view-transitions';
import { writeItem } from '@core/storage/browser-storage';
import { DIRECTIONS, initialLanguage, Language, LOCALES } from './language';

@Injectable({ providedIn: 'root' })
export class LanguageStore {
  private readonly transloco = inject(TranslocoService);
  private readonly transitions = inject(ViewTransitions);
  private readonly current = signal(initialLanguage());

  readonly language = this.current.asReadonly();
  readonly locale = computed(() => LOCALES[this.current()]);
  readonly other = computed<Language>(() => (this.current() === 'ar' ? 'en' : 'ar'));

  /** Waits for the text to load, so direction and wording change in the same frame. */
  async use(language: Language): Promise<void> {
    if (language === this.current()) return;
    await firstValueFrom(this.transloco.load(language));
    writeItem('halden.language', language);
    this.transitions.run(() => {
      document.documentElement.lang = language;
      document.documentElement.dir = DIRECTIONS[language];
      this.transloco.setActiveLang(language);
      this.current.set(language);
    });
  }
}
