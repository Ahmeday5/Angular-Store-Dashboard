import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { ApiError } from '@core/http/api-error';
import { AuthStore, Credentials } from '@domain/auth/auth.store';
import { Brand } from '@shared/ui/brand/brand';
import { PreferencesMenu } from '@shared/ui/preferences-menu/preferences-menu';

/** Public DummyJSON test account, shown on the page so visitors can look around. */
const DEMO_ADMIN: Credentials = { username: 'emilys', password: 'emilyspass' };

@Component({
  selector: 'app-login',
  imports: [Brand, PreferencesMenu, ReactiveFormsModule, RouterLink, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /** Bound from the query string: the admin page the visitor asked for. */
  readonly returnUrl = input<string>();

  protected readonly demo = DEMO_ADMIN;
  protected readonly form = inject(NonNullableFormBuilder).group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });
  protected readonly signingIn = signal(false);
  /** Translation key. */
  protected readonly error = signal<string | null>(null);

  protected submit(): void {
    if (this.form.invalid) {
      this.error.set('login.missing');
      return;
    }
    this.signIn(this.form.getRawValue());
  }

  protected signIn(credentials: Credentials): void {
    if (this.signingIn()) return;
    this.signingIn.set(true);
    this.error.set(null);
    this.auth
      .login(credentials)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => void this.router.navigateByUrl(this.destination(), { replaceUrl: true }),
        error: (error: unknown) => {
          this.signingIn.set(false);
          this.error.set(messageKeyFor(error));
        },
      });
  }

  /** Only admin pages are accepted, since anyone can edit the address. */
  private destination(): string {
    const url = this.returnUrl() ?? '';
    return /^\/admin([/?#]|$)/.test(url) ? url : '/admin';
  }
}

function messageKeyFor(error: unknown): string {
  if (!(error instanceof ApiError)) return 'errors.generic';
  return error.status === 400 ? 'login.wrong' : error.messageKey;
}
