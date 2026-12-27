import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-error-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'alert', class: 'd-block' },
  template: `
    <div class="text-center py-6 px-3">
      <i class="bi bi-exclamation-triangle fs-1 text-danger" aria-hidden="true"></i>
      <h2 class="h4 mt-3">{{ title() }}</h2>
      <p class="text-secondary mb-4">{{ message() }}</p>
      <button type="button" class="btn btn-primary" (click)="retry.emit()">Try again</button>
    </div>
  `,
})
export class ErrorState {
  readonly title = input('This did not load');
  readonly message = input.required<string>();
  readonly retry = output<void>();
}
