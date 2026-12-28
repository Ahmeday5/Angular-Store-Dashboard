import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { ToastService } from '@core/feedback/toast.service';
import { MoneyPipe, NumberPipe } from '@core/i18n/format.pipes';
import { CartStore } from '@domain/cart/cart.store';
import { Customer } from '@domain/orders/order.model';
import { OrdersStore } from '@domain/orders/orders.store';
import { Reveal } from '@shared/motion/reveal';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { CartTotals } from '../components/cart-totals/cart-totals';

interface Field {
  /** Also the name of its label and error translations. */
  name: keyof Customer;
  type: string;
  autocomplete: string;
}

const FIELDS: readonly Field[] = [
  { name: 'name', type: 'text', autocomplete: 'name' },
  { name: 'email', type: 'email', autocomplete: 'email' },
  { name: 'phone', type: 'tel', autocomplete: 'tel' },
  { name: 'address', type: 'text', autocomplete: 'street-address' },
  { name: 'city', type: 'text', autocomplete: 'address-level2' },
];

/** At least one character that is not a space. */
const NOT_BLANK = Validators.pattern(/\S/);
const PHONE = Validators.pattern(/^\s*\+?(?:[\s()-]*\d){7,15}\s*$/);

@Component({
  selector: 'app-checkout',
  imports: [
    CartTotals,
    MoneyPipe,
    NumberPipe,
    PageHeader,
    ReactiveFormsModule,
    Reveal,
    RouterLink,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './checkout.html',
  styleUrl: './checkout.scss',
})
export class Checkout {
  protected readonly cart = inject(CartStore);
  private readonly orders = inject(OrdersStore);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly transloco = inject(TranslocoService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly fields = FIELDS;
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, NOT_BLANK]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, PHONE]],
    address: ['', [Validators.required, NOT_BLANK]],
    city: ['', [Validators.required, NOT_BLANK]],
  });
  protected readonly placing = signal(false);

  protected showError(name: keyof Customer): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  protected async placeOrder(): Promise<void> {
    if (this.placing()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.host.nativeElement.querySelector<HTMLElement>('input.ng-invalid')?.focus();
      return;
    }
    // The cart can be emptied from another tab while this page is open.
    if (this.cart.count() === 0) {
      void this.router.navigate(['/shop/cart']);
      return;
    }

    this.placing.set(true);
    const { name, email, phone, address, city } = this.form.getRawValue();
    const order = this.orders.place(
      {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
      },
      this.cart.lines(),
    );
    this.toasts.show(this.transloco.translate('checkout.placed'));
    try {
      await this.router.navigate(['/shop/orders', order.id], {
        replaceUrl: true,
        state: { justPlaced: true },
      });
    } finally {
      // Emptied last, so the summary does not drop to zero while the next page loads.
      this.cart.clear();
    }
  }
}
