import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-error-state',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'alert', class: 'd-block' },
  templateUrl: './error-state.html',
})
export class ErrorState {
  readonly messageKey = input.required<string>();
  readonly retry = output<void>();
}
