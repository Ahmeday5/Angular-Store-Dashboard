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
import { ApiError } from '../../core/models/api-error.model';
import { AuthStore, Credentials } from '../../core/state/auth.store';
import { Brand } from '../../shared/components/brand/brand';

/** Public DummyJSON test account, shown on the page so visitors can look around. */
const DEMO_ADMIN: Credentials = { username: 'emilys', password: 'emilyspass' };

@Component({
  selector: 'app-login',
  imports: [Brand, ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.html',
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
  protected readonly error = signal<string | null>(null);

  protected submit(): void {
    if (this.form.invalid) {
      this.error.set('Enter a username and password.');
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
          this.error.set(messageFor(error));
        },
      });
  }

  /** Only admin pages are accepted, since anyone can edit the address. */
  private destination(): string {
    const url = this.returnUrl() ?? '';
    return /^\/admin([/?#]|$)/.test(url) ? url : '/admin';
  }
}

function messageFor(error: unknown): string {
  if (!(error instanceof ApiError)) return 'Something went wrong. Try again.';
  return error.status === 400 ? 'Wrong username or password.' : error.message;
}
