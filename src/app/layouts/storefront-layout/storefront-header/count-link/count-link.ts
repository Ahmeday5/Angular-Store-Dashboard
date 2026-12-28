import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { NumberPipe, PluralPipe } from '@core/i18n/format.pipes';

/** Icon link with a count badge, for the cart and wishlist. */
@Component({
  selector: 'app-count-link',
  imports: [NumberPipe, PluralPipe, RouterLink, RouterLinkActive, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './count-link.html',
  styleUrl: './count-link.scss',
  host: { class: 'd-inline-block flex-shrink-0' },
})
export class CountLink {
  /** Translation key. */
  readonly label = input.required<string>();
  readonly path = input.required<string>();
  readonly icon = input.required<string>();
  readonly count = input.required<number>();
}
