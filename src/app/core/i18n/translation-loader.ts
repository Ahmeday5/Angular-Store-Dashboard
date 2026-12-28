import { Injectable } from '@angular/core';
import { Translation, TranslocoLoader } from '@jsverse/transloco';
import { Language } from './language';

/** Bundled as lazy chunks, so each visitor downloads only the language they use. */
const TRANSLATIONS: Record<Language, () => Promise<{ default: Translation }>> = {
  en: () => import('../../../i18n/en.json'),
  ar: () => import('../../../i18n/ar.json'),
};

@Injectable({ providedIn: 'root' })
export class TranslationLoader implements TranslocoLoader {
  async getTranslation(language: Language): Promise<Translation> {
    return (await TRANSLATIONS[language]()).default;
  }
}
