import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Page title with optional summary. Project page-level actions as content. */
@Component({
  selector: 'app-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block mb-4' },
  template: `
    <header class="d-flex flex-wrap align-items-end justify-content-between gap-3">
      <div>
        <h1 class="mb-0">{{ heading() }}</h1>
        @if (summary()) {
          <p class="text-secondary mt-2 mb-0">{{ summary() }}</p>
        }
      </div>
      <ng-content />
    </header>
  `,
})
export class PageHeader {
  readonly heading = input.required<string>();
  readonly summary = input<string>();
}
