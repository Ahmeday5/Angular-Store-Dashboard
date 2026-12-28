import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Customer } from '../../../core/models/order.model';
import { ToastService } from '../../../core/services/toast.service';
import { CartStore } from '../../../core/state/cart.store';
import { OrdersStore } from '../../../core/state/orders.store';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { CartTotals } from '../components/cart-totals/cart-totals';

interface Field {
  name: keyof Customer;
  label: string;
  type: string;
  autocomplete: string;
  error: string;
}

const FIELDS: readonly Field[] = [
  {
    name: 'name',
    label: 'Full name',
    type: 'text',
    autocomplete: 'name',
    error: 'Enter a name.',
  },
  {
    name: 'email',
    label: 'Email',
    type: 'email',
    autocomplete: 'email',
    error: 'Enter an email like name@example.com.',
  },
  {
    name: 'phone',
    label: 'Phone',
    type: 'tel',
    autocomplete: 'tel',
    error: 'Enter a phone number with 7 to 15 digits.',
  },
  {
    name: 'address',
    label: 'Street address',
    type: 'text',
    autocomplete: 'street-address',
    error: 'Enter an address.',
  },
  {
    name: 'city',
    label: 'City',
    type: 'text',
    autocomplete: 'address-level2',
    error: 'Enter a city.',
  },
];

/** At least one character that is not a space. */
const NOT_BLANK = Validators.pattern(/\S/);
const PHONE = Validators.pattern(/^\s*\+?(?:[\s()-]*\d){7,15}\s*$/);

@Component({
  selector: 'app-checkout',
  imports: [CartTotals, CurrencyPipe, PageHeader, ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './checkout.html',
  styles: `
    /* Keeps a field focused after a failed submit clear of the sticky header. */
    .form-control {
      scroll-margin-top: calc(var(--app-header-height) + 3rem);
    }
  `,
})
export class Checkout {
  protected readonly cart = inject(CartStore);
  private readonly orders = inject(OrdersStore);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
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
    this.toasts.show('Order placed');
    try {
      await this.router.navigate(['/shop/orders', order.id], { replaceUrl: true });
    } finally {
      // Emptied last, so the summary does not drop to zero while the next page loads.
      this.cart.clear();
    }
  }
}
