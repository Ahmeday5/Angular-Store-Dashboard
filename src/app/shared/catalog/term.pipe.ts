import { inject, Pipe, PipeTransform } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

/**
 * Translates fixed wording from the product API, such as `mens-shirts` or `Ships in 1 week`.
 * Wording that is not in the dictionary is shown as it came. Impure, as it follows the language.
 */
@Pipe({ name: 'term', pure: false })
export class TermPipe implements PipeTransform {
  private readonly transloco = inject(TranslocoService);

  transform(value: string, group: 'category' | 'policy'): string {
    const slug = value.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const terms = this.transloco.getTranslation(this.transloco.getActiveLang());
    return (terms[`terms.${group}.${slug}`] as string | undefined) ?? sentenceCase(value);
  }
}

function sentenceCase(value: string): string {
  const words = value.replaceAll('-', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}
