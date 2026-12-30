import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { ToastService } from '@core/feedback/toast.service';
import { messageKeyOf } from '@core/http/api-error';
import { AuthStore } from '@domain/auth/auth.store';
import { NOT_BLANK } from '@shared/forms/patterns';
import { FormField } from '../../components/form-field/form-field';

/** Signs in to the shopper's account, or opens a new one. */
@Component({
  selector: 'app-sign-in',
  imports: [FormField, ReactiveFormsModule, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sign-in.html',
})
export class SignIn {
  private readonly auth = inject(AuthStore);
  private readonly toasts = inject(ToastService);
  private readonly transloco = inject(TranslocoService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly isNew = signal(false);
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, NOT_BLANK]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });
  protected readonly submitted = signal(false);
  protected readonly sending = signal(false);
  /** Translation key. */
  protected readonly problem = signal('');

  constructor() {
    this.choose(false);
  }

  protected choose(isNew: boolean): void {
    this.isNew.set(isNew);
    this.problem.set('');
    this.submitted.set(false);
    // A disabled field does not count when the form is checked.
    this.form.controls.name[isNew ? 'enable' : 'disable']();
  }

  protected submit(): void {
    this.submitted.set(true);
    this.problem.set('');
    if (this.form.invalid) {
      this.host.nativeElement.querySelector<HTMLElement>('input.ng-invalid')?.focus();
      return;
    }
    if (this.sending()) return;
    this.sending.set(true);
    const { name, email, password } = this.form.getRawValue();
    const credentials = { email: email.trim(), password };
    const request = this.isNew()
      ? this.auth.register({ ...credentials, name: name.trim() })
      : this.auth.signIn(credentials);
    request.subscribe({
      next: () =>
        this.toasts.show(
          this.transloco.translate('account.welcome', { name: this.auth.account()?.name }),
        ),
      error: (error: unknown) => {
        this.sending.set(false);
        this.problem.set(messageKeyOf(error));
      },
    });
  }
}
