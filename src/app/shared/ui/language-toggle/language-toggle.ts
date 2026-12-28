import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LanguageStore } from '@core/i18n/language.store';

/** One tap to the other language. Its label is written in the language it leads to. */
@Component({
  selector: 'app-language-toggle',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './language-toggle.html',
})
export class LanguageToggle {
  protected readonly store = inject(LanguageStore);
}
