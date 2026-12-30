import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Observable } from 'rxjs';
import { ConfirmService } from '@core/feedback/confirm.service';
import { ToastService } from '@core/feedback/toast.service';
import { messageKeyOf } from '@core/http/api-error';
import { AuthStore } from '@domain/auth/auth.store';
import { CompareStore } from '@domain/catalog/compare.store';
import { RecentlyViewedStore } from '@domain/catalog/recently-viewed.store';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { AddressBook } from './address-book/address-book';
import { SignIn } from './sign-in/sign-in';

@Component({
  selector: 'app-account',
  imports: [AddressBook, PageHeader, RouterLink, SignIn, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './account.html',
})
export class Account {
  protected readonly auth = inject(AuthStore);
  private readonly recent = inject(RecentlyViewedStore);
  private readonly compare = inject(CompareStore);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  protected readonly busy = signal(false);

  protected signOut(): void {
    this.run(this.auth.signOut(), 'account.signedOut');
  }

  protected async forget(): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: this.transloco.translate('account.forgetTitle'),
      message: this.transloco.translate('account.forgetConfirm'),
      confirmLabel: this.transloco.translate('account.forgetButton'),
      destructive: true,
    });
    if (!confirmed) return;
    this.recent.clear();
    this.compare.clear();
    this.run(this.auth.forget(), 'account.forgotten');
  }

  private run(request: Observable<void>, doneKey: string): void {
    this.busy.set(true);
    request.subscribe({
      next: () => {
        this.busy.set(false);
        this.toasts.show(this.transloco.translate(doneKey));
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.toasts.show(this.transloco.translate(messageKeyOf(error)), 'danger');
      },
    });
  }
}
