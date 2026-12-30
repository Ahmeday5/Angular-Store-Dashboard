import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { parseDateText, toDateText } from '@core/dates/date-text';
import { ToastService } from '@core/feedback/toast.service';
import { messageKeyOf } from '@core/http/api-error';
import { Coupon, COUPON_KINDS, CouponDraft, CouponsService } from '@domain/coupons/coupons.service';
import { Drawer } from '@shared/ui/drawer/drawer';

const MAX_USES = 1_000_000;

/** Adds a coupon, or changes one. Remove it when `closed` fires. */
@Component({
  selector: 'app-coupon-form',
  imports: [Drawer, ReactiveFormsModule, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './coupon-form.html',
})
export class CouponForm implements OnInit {
  private readonly coupons = inject(CouponsService);
  private readonly toasts = inject(ToastService);
  private readonly transloco = inject(TranslocoService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly drawer = viewChild.required(Drawer);

  /** Null for a new one. */
  readonly coupon = input.required<Coupon | null>();
  readonly closed = output<void>();

  protected readonly kinds = COUPON_KINDS;
  protected readonly form = new FormGroup(
    {
      code: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(/^\s*[A-Za-z\d]{3,20}\s*$/)],
      }),
      kind: new FormControl<Coupon['kind']>('percent', { nonNullable: true }),
      value: new FormControl<number | null>(null),
      minTotal: new FormControl<number | null>(null, Validators.min(0)),
      maxUses: new FormControl<number | null>(null, [
        Validators.min(1),
        Validators.max(MAX_USES),
        Validators.pattern(/^\d+$/),
      ]),
      expires: new FormControl('', { nonNullable: true }),
      active: new FormControl(true, { nonNullable: true }),
    },
    { validators: checkValue },
  );
  protected readonly submitted = signal(false);
  protected readonly sending = signal(false);
  /** Translation key. */
  protected readonly problem = signal('');

  ngOnInit(): void {
    const coupon = this.coupon();
    if (!coupon) return;
    const { code, kind, value, minTotal, maxUses, expiresAt, active } = coupon;
    this.form.setValue({
      code,
      kind,
      value: value || null,
      minTotal: minTotal || null,
      maxUses,
      expires: expiresAt ? toDateText(new Date(expiresAt)) : '',
      active,
    });
    this.form.controls.code.disable();
  }

  protected showError(name: 'code' | 'minTotal' | 'maxUses'): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || this.submitted());
  }

  protected showValueError(): boolean {
    return this.form.hasError('value') && (this.form.controls.value.touched || this.submitted());
  }

  protected save(): void {
    this.submitted.set(true);
    this.problem.set('');
    if (this.form.invalid) {
      const field = this.host.nativeElement.querySelector<HTMLElement>('input.ng-invalid');
      (field ?? this.host.nativeElement.querySelector<HTMLElement>('#coupon-value'))?.focus();
      return;
    }
    if (this.sending()) return;
    this.sending.set(true);
    const values = this.form.getRawValue();
    const code = values.code.trim().toUpperCase();
    const draft: CouponDraft = {
      kind: values.kind,
      value: values.kind === 'shipping' ? 0 : (values.value ?? 0),
      minTotal: values.minTotal ?? 0,
      maxUses: values.maxUses,
      expiresAt: endOfDay(values.expires),
      active: values.active,
    };
    const request = this.coupon()
      ? this.coupons.update(code, draft)
      : this.coupons.create(code, draft);
    request.subscribe({
      next: () => {
        this.toasts.show(this.transloco.translate('admin.coupons.saved', { code }));
        this.drawer().close();
      },
      error: (error: unknown) => {
        this.sending.set(false);
        this.problem.set(messageKeyOf(error));
      },
    });
  }
}

function checkValue(group: AbstractControl): ValidationErrors | null {
  const { kind, value } = group.value as { kind: Coupon['kind']; value: number | null };
  if (kind === 'shipping') return null;
  const valid =
    value !== null && value > 0 && (kind === 'fixed' || (Number.isInteger(value) && value <= 100));
  return valid ? null : { value: true };
}

/** The coupon still works on the day it expires. */
function endOfDay(text: string): string | null {
  const day = parseDateText(text);
  day?.setHours(23, 59, 59);
  return day?.toISOString() ?? null;
}
