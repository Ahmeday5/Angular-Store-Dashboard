import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Page title with optional summary. Project page-level actions as content. */
@Component({
  selector: 'app-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block mb-4' },
  templateUrl: './page-header.html',
})
export class PageHeader {
  readonly heading = input.required<string>();
  readonly summary = input<string>();
}
