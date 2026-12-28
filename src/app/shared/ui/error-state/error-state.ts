import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-error-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'alert', class: 'd-block' },
  templateUrl: './error-state.html',
})
export class ErrorState {
  readonly title = input('This did not load');
  readonly message = input.required<string>();
  readonly retry = output<void>();
}
