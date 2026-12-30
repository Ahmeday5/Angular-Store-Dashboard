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
import { messageKeyOf } from '@core/http/api-error';
import { AuthStore, Credentials } from '@domain/auth/auth.store';
import { Brand } from '@shared/ui/brand/brand';
import { LanguageToggle } from '@shared/ui/language-toggle/language-toggle';
import { PreferencesMenu } from '@shared/ui/preferences-menu/preferences-menu';
import { ThemeToggle } from '@shared/ui/theme-toggle/theme-toggle';
import { LoginShowcase } from './login-showcase/login-showcase';

/** Public on purpose, and shown on the page so visitors can look around. */
const DEMO_ADMIN: Credentials = { username: 'admin', password: 'demo-admin' };
/** Handles orders and customers, and nothing else. */
const DEMO_STAFF: Credentials = { username: 'staff', password: 'demo-staff' };

@Component({
  selector: 'app-login',
  imports: [
    Brand,
    LanguageToggle,
    LoginShowcase,
    PreferencesMenu,
    ReactiveFormsModule,
    RouterLink,
    ThemeToggle,
    TranslocoPipe,
  ],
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
  protected readonly demoStaff = DEMO_STAFF;
  protected readonly form = inject(NonNullableFormBuilder).group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });
  protected readonly signingIn = signal(false);
  /** Signed in, while the admin area loads. */
  protected readonly done = signal(false);
  protected readonly submitted = signal(false);
  protected readonly passwordVisible = signal(false);
  protected readonly capsLock = signal(false);
  /** Translation key. */
  protected readonly error = signal<string | null>(null);

  protected isMissing(field: keyof Credentials): boolean {
    return this.submitted() && this.form.controls[field].invalid;
  }

  protected checkCapsLock(event: KeyboardEvent): void {
    this.capsLock.set(event.getModifierState?.('CapsLock') ?? false);
  }

  protected signInAsDemo(account: Credentials): void {
    this.form.setValue(account);
    this.signIn(account);
  }

  protected submit(): void {
    this.submitted.set(true);
    if (this.form.invalid) {
      this.error.set('login.missing');
      return;
    }
    this.signIn(this.form.getRawValue());
  }

  private signIn(credentials: Credentials): void {
    if (this.signingIn()) return;
    this.signingIn.set(true);
    this.error.set(null);
    this.auth
      .login(credentials)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.done.set(true);
          void this.router.navigateByUrl(this.destination(), { replaceUrl: true });
        },
        error: (error: unknown) => {
          this.signingIn.set(false);
          this.error.set(messageKeyOf(error));
        },
      });
  }

  /** Only admin pages are accepted, since anyone can edit the address. */
  private destination(): string {
    const url = this.returnUrl() ?? '';
    return /^\/admin([/?#]|$)/.test(url) ? url : '/admin';
  }
}
