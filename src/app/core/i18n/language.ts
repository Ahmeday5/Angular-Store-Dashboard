export const LANGUAGES = ['en', 'ar'] as const;
export type Language = (typeof LANGUAGES)[number];

/** Arabic keeps Latin digits, which is what Egyptian shops usually show for prices. */
export const LOCALES: Record<Language, string> = { en: 'en-US', ar: 'ar-EG-u-nu-latn' };

export const DIRECTIONS: Record<Language, 'ltr' | 'rtl'> = { en: 'ltr', ar: 'rtl' };

/** `public/boot.js` picks the language before the app starts and puts it on the page. */
export function initialLanguage(): Language {
  return document.documentElement.lang === 'ar' ? 'ar' : 'en';
}
