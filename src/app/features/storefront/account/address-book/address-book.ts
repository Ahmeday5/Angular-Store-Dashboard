import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Observable } from 'rxjs';
import { ConfirmService } from '@core/feedback/confirm.service';
import { ToastService } from '@core/feedback/toast.service';
import { messageKeyOf } from '@core/http/api-error';
import { loadable } from '@core/http/loadable';
import { DataChanges } from '@core/sync/data-changes';
import { Address, AddressesService } from '@domain/account/addresses.service';
import { NOT_BLANK, PHONE } from '@shared/forms/patterns';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { FormField } from '../../components/form-field/form-field';

/** The server refuses more than this. */
const MAX_ADDRESSES = 10;

@Component({
  selector: 'app-address-book',
  imports: [ErrorState, FormField, ReactiveFormsModule, Skeleton, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './address-book.html',
})
export class AddressBook {
  private readonly service = inject(AddressesService);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(ToastService);
  private readonly transloco = inject(TranslocoService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Another account has other addresses. */
  protected readonly addresses = loadable(
    inject(DataChanges).version('session'),
    () => this.service.list(),
    { keepPrevious: true },
  );
  protected readonly max = MAX_ADDRESSES;

  protected readonly form = inject(NonNullableFormBuilder).group({
    label: ['', [Validators.required, NOT_BLANK, Validators.maxLength(30)]],
    name: ['', [Validators.required, NOT_BLANK, Validators.maxLength(80)]],
    phone: ['', [Validators.required, PHONE]],
    address: ['', [Validators.required, NOT_BLANK]],
    city: ['', [Validators.required, NOT_BLANK, Validators.maxLength(80)]],
  });
  protected readonly fields = [
    { name: 'label', type: 'text', autocomplete: 'off' },
    { name: 'name', type: 'text', autocomplete: 'name' },
    { name: 'phone', type: 'tel', autocomplete: 'tel' },
    { name: 'address', type: 'text', autocomplete: 'street-address' },
    { name: 'city', type: 'text', autocomplete: 'address-level2' },
  ] as const;

  /** The id of the address in the form, or `new`. Null while the form is closed. */
  protected readonly editing = signal<string | null>(null);
  protected readonly submitted = signal(false);
  protected readonly busy = signal(false);

  protected edit(address?: Address): void {
    this.form.reset(
      address && {
        label: address.label,
        name: address.name,
        phone: address.phone,
        address: address.address,
        city: address.city,
      },
    );
    this.submitted.set(false);
    this.editing.set(address?.id ?? 'new');
  }

  protected save(): void {
    this.submitted.set(true);
    if (this.form.invalid) {
      this.host.nativeElement.querySelector<HTMLElement>('input.ng-invalid')?.focus();
      return;
    }
    const id = this.editing();
    this.run(
      this.service.save(this.form.getRawValue(), id && id !== 'new' ? id : undefined),
      'account.addressSaved',
    );
  }

  protected async delete({ id, label }: Address): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: this.transloco.translate('account.deleteAddress'),
      message: this.transloco.translate('account.deleteAddressBody', { label }),
      confirmLabel: this.transloco.translate('common.delete'),
      destructive: true,
    });
    if (confirmed) this.run(this.service.delete(id), 'account.addressDeleted');
  }

  private run(request: Observable<unknown>, doneKey: string): void {
    if (this.busy()) return;
    this.busy.set(true);
    request.subscribe({
      next: () => {
        this.busy.set(false);
        this.editing.set(null);
        this.addresses.reload();
        this.toasts.show(this.transloco.translate(doneKey));
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.toasts.show(this.transloco.translate(messageKeyOf(error)), 'danger');
      },
    });
  }
}
