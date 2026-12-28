import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { MoneyPipe } from '@core/i18n/format.pipes';
import { PointerDepth } from '@shared/motion/pointer-depth';
import { AnimatedNumber } from '@shared/ui/animated-number/animated-number';

/** A made-up preview of the dashboard, drawn next to the sign-in form. */
@Component({
  selector: 'app-login-showcase',
  imports: [AnimatedNumber, MoneyPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login-showcase.html',
  styleUrl: './login-showcase.scss',
  hostDirectives: [PointerDepth],
})
export class LoginShowcase {
  protected readonly bars = [38, 55, 46, 72, 60, 88, 100];
}
