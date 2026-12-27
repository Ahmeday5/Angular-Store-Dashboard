import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Project the call to action as content. */
@Component({
  selector: 'app-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block' },
  template: `
    <div class="text-center py-6 px-3">
      <i class="bi {{ icon() }} display-4 text-primary" aria-hidden="true"></i>
      <h2 class="h4 mt-3">{{ title() }}</h2>
      <p class="text-secondary mb-4">{{ message() }}</p>
      <ng-content />
    </div>
  `,
})
export class EmptyState {
  readonly icon = input('bi-inbox');
  readonly title = input.required<string>();
  readonly message = input.required<string>();
}
