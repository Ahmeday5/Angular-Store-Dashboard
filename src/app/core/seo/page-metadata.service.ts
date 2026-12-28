import { effect, inject, Injectable, signal } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { TranslocoService } from '@jsverse/transloco';
import { LanguageStore } from '@core/i18n/language.store';

const SITE_NAME = 'Halden';

/** Fixed text, such as a product's own title, or translation keys. */
export type PageInfo =
  { title: string; description: string } | { titleKey?: string; descriptionKey?: string };

/** Keeps the tab title, description and link preview tags in step with the page and language. */
@Injectable({ providedIn: 'root' })
export class PageMetadata {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly transloco = inject(TranslocoService);
  private readonly language = inject(LanguageStore);
  private readonly page = signal<PageInfo | null>(null);

  constructor() {
    effect(() => {
      const page = this.page();
      const language = this.language.language();
      if (page) this.apply(page, language);
    });
  }

  set(page: PageInfo): void {
    this.page.set(page);
  }

  private apply(page: PageInfo, language: string): void {
    const translate = (key: string) => this.transloco.translate<string>(key, {}, language);
    const { title, description } =
      'title' in page
        ? page
        : {
            title: page.titleKey && translate(page.titleKey),
            description: translate(page.descriptionKey ?? 'seo.default'),
          };
    const fullTitle = title ? `${title} | ${SITE_NAME}` : SITE_NAME;
    this.title.setTitle(fullTitle);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: fullTitle });
    this.meta.updateTag({ property: 'og:description', content: description });
  }
}
