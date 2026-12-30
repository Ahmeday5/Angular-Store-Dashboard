import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { catchError, firstValueFrom, map, of } from 'rxjs';
import { ToastService } from '@core/feedback/toast.service';
import { ApiError, messageKeyOf } from '@core/http/api-error';
import { MoneyPipe, NumberPipe } from '@core/i18n/format.pipes';
import { Address, AddressesService } from '@domain/account/addresses.service';
import { AuthStore } from '@domain/auth/auth.store';
import { CartStore } from '@domain/cart/cart.store';
import { cartQuote, CheckoutStore } from '@domain/orders/checkout.store';
import { PaymentMethod, ShippingMethod } from '@domain/orders/order.model';
import { OrdersService } from '@domain/orders/orders.service';
import { ShopConfigStore } from '@domain/shop/shop-config.store';
import { NOT_BLANK, PHONE } from '@shared/forms/patterns';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { CartTotals } from '../components/cart-totals/cart-totals';
import { FormField } from '../components/form-field/form-field';

/** Also the names of their translations, and the values of `step` in the address. */
const STEPS = ['address', 'shipping', 'payment', 'review'] as const;
type Step = (typeof STEPS)[number];

@Component({
  selector: 'app-checkout',
  imports: [
    CartTotals,
    FormField,
    MoneyPipe,
    NumberPipe,
    PageHeader,
    ReactiveFormsModule,
    RouterLink,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './checkout.html',
  styleUrl: './checkout.scss',
})
export class Checkout {
  protected readonly cart = inject(CartStore);
  protected readonly checkout = inject(CheckoutStore);
  protected readonly shop = inject(ShopConfigStore);
  private readonly orders = inject(OrdersService);
  private readonly addressBook = inject(AddressesService);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toasts = inject(ToastService);
  private readonly transloco = inject(TranslocoService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Bound from the query, so the back button goes back one step. */
  readonly step = input<string>();

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, NOT_BLANK, Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, PHONE]],
    address: ['', [Validators.required, NOT_BLANK]],
    city: ['', [Validators.required, NOT_BLANK, Validators.maxLength(80)]],
  });
  protected readonly fields = [
    { name: 'name', type: 'text', autocomplete: 'name' },
    { name: 'email', type: 'email', autocomplete: 'email' },
    { name: 'phone', type: 'tel', autocomplete: 'tel' },
    { name: 'address', type: 'text', autocomplete: 'street-address' },
    { name: 'city', type: 'text', autocomplete: 'address-level2' },
  ] as const;
  private readonly addressIsValid = toSignal(
    this.form.statusChanges.pipe(map(() => this.form.valid)),
    { initialValue: false },
  );

  protected readonly steps = STEPS;
  /** Nothing after the address opens before it is filled in, whatever the link says. */
  protected readonly current = computed<Step>(() => {
    const asked = STEPS.find((step) => step === this.step());
    return asked && this.addressIsValid() ? asked : 'address';
  });
  protected readonly position = computed(() => STEPS.indexOf(this.current()));

  protected readonly saved = toSignal(this.addressBook.list().pipe(catchError(() => of([]))), {
    initialValue: [],
  });
  /** The saved address in use. Null for one typed in. */
  protected readonly savedId = signal<string | null>(null);
  protected readonly saveAddress = signal(false);

  protected readonly shippingMethods: readonly ShippingMethod[] = ['standard', 'express'];
  protected readonly payment = signal<PaymentMethod>('cash');
  protected readonly outcomes = ['approve', 'decline'] as const;
  protected readonly cardOutcome = signal<(typeof this.outcomes)[number]>('approve');

  protected readonly quote = cartQuote();
  protected readonly total = computed(() => {
    const state = this.quote.state();
    return state.status === 'ready' && !state.refreshing ? state.data?.total : undefined;
  });
  protected readonly submitted = signal(false);
  protected readonly placing = signal(false);
  /** The same for every attempt, so an answer lost on the way never leads to a second order. */
  private readonly requestId = crypto.randomUUID();

  constructor() {
    effect(() => {
      const account = this.auth.account();
      const [first] = this.saved();
      // Only fills an untouched form.
      if (this.form.dirty) return;
      if (account) this.form.patchValue({ name: account.name, email: account.email });
      if (first && !this.savedId()) this.useSaved(first);
    });
  }

  protected useSaved({ id, name, phone, address, city }: Address): void {
    this.savedId.set(id);
    this.form.patchValue({ name, phone, address, city });
  }

  protected useNew(): void {
    this.savedId.set(null);
    this.form.patchValue({ phone: '', address: '', city: '' });
  }

  protected submitAddress(): void {
    this.submitted.set(true);
    if (this.form.invalid) {
      this.host.nativeElement.querySelector<HTMLElement>('input.ng-invalid')?.focus();
      return;
    }
    this.goTo('shipping');
  }

  protected goTo(step: Step): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: { step } });
    // The new step starts at the top, which can be off screen on a phone.
    this.host.nativeElement.querySelector('.steps')?.scrollIntoView({ block: 'nearest' });
  }

  protected async placeOrder(): Promise<void> {
    const expectedTotal = this.total();
    if (this.placing() || expectedTotal === undefined) return;
    this.placing.set(true);
    try {
      const order = await firstValueFrom(
        this.orders.place({
          requestId: this.requestId,
          shippingMethod: this.checkout.shippingMethod(),
          couponCode: this.checkout.couponCode(),
          paymentMethod: this.payment(),
          customer: this.customer(),
          expectedTotal,
        }),
      );
      const paid = this.payment() === 'cash' || (await this.pay(order.id));
      if (this.saveAddress() && !this.savedId()) await this.remember();
      if (paid) this.toasts.show(this.transloco.translate('checkout.placed'));

      await this.router.navigate(['/shop/orders', order.id], {
        replaceUrl: true,
        state: { justPlaced: paid },
      });
      // Last, so the summary does not disappear while the next page loads.
      this.checkout.reset();
      this.cart.reload();
    } catch (error) {
      this.placing.set(false);
      this.fail(error);
      // Something changed on the server: show what is true now, and let the shopper decide.
      if (error instanceof ApiError && error.status === 409) {
        this.cart.reload();
        this.quote.reload();
      }
    }
  }

  /** The order stays, and can be paid for from its page. */
  private async pay(id: string): Promise<boolean> {
    try {
      await firstValueFrom(this.orders.pay(id, this.cardOutcome()));
      return true;
    } catch (error) {
      this.fail(error);
      return false;
    }
  }

  private async remember(): Promise<void> {
    const { name, phone, address, city } = this.customer();
    try {
      await firstValueFrom(
        this.addressBook.save({ label: city.slice(0, 30), name, phone, address, city }),
      );
    } catch (error) {
      this.fail(error);
    }
  }

  private customer() {
    const { name, email, phone, address, city } = this.form.getRawValue();
    return {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      address: address.trim(),
      city: city.trim(),
    };
  }

  private fail(error: unknown): void {
    this.toasts.show(this.transloco.translate(messageKeyOf(error)), 'danger');
  }
}
