import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { ConfirmService } from '@core/feedback/confirm.service';
import { ToastService } from '@core/feedback/toast.service';
import { messageKeyOf } from '@core/http/api-error';
import { loadable } from '@core/http/loadable';
import { DayPipe, MoneyPipe, NumberPipe, PercentagePipe } from '@core/i18n/format.pipes';
import { Coupon, CouponsService, couponState, CouponState } from '@domain/coupons/coupons.service';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { CouponForm } from './coupon-form/coupon-form';

const TONES: Record<CouponState, string> = {
  active: 'text-bg-success',
  paused: 'text-bg-secondary',
  expired: 'text-bg-danger',
  usedUp: 'text-bg-danger',
};

@Component({
  selector: 'app-coupons',
  imports: [
    CouponForm,
    DayPipe,
    EmptyState,
    ErrorState,
    MoneyPipe,
    NumberPipe,
    PageHeader,
    PercentagePipe,
    Skeleton,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './coupons.html',
})
export class Coupons {
  private readonly coupons = inject(CouponsService);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  protected readonly list = loadable(this.coupons.version, () => this.coupons.list(), {
    keepPrevious: true,
  });
  protected readonly stateOf = couponState;
  protected readonly tones = TONES;

  /** The coupon in the form, or `new`. Null while the form is closed. */
  protected readonly editing = signal<Coupon | 'new' | null>(null);

  protected toggle(coupon: Coupon): void {
    const { code, kind, value, minTotal, maxUses, expiresAt, active } = coupon;
    const draft = { kind, value, minTotal, maxUses, expiresAt, active: !active };
    this.coupons.update(code, draft).subscribe({
      error: (error: unknown) => {
        this.fail(error);
        // Puts the switch back where it was.
        this.list.reload();
      },
    });
  }

  protected async delete({ code }: Coupon): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: this.transloco.translate('admin.coupons.deleteTitle'),
      message: this.transloco.translate('admin.coupons.deleteBody', { code }),
      confirmLabel: this.transloco.translate('common.delete'),
      destructive: true,
    });
    if (!confirmed) return;
    this.coupons.delete(code).subscribe({
      next: () => this.toasts.show(this.transloco.translate('admin.coupons.deleted', { code })),
      error: (error: unknown) => this.fail(error),
    });
  }

  private fail(error: unknown): void {
    this.toasts.show(this.transloco.translate(messageKeyOf(error)), 'danger');
  }
}
