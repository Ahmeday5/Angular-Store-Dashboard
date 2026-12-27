import { inject, Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

const SITE_NAME = 'Halden';
const DEFAULT_DESCRIPTION =
  'Halden is a portfolio demo: an e-commerce storefront and admin dashboard built with Angular.';

/** Keeps the tab title, description and link preview tags in step with the current page. */
@Injectable({ providedIn: 'root' })
export class PageMetadata {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);

  set(pageTitle?: string, description = DEFAULT_DESCRIPTION): void {
    const title = pageTitle ? `${pageTitle} | ${SITE_NAME}` : SITE_NAME;
    this.title.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
  }
}
