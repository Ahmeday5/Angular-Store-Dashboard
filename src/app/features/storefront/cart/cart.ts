import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { ConfirmService } from '@core/feedback/confirm.service';
import { MoneyPipe } from '@core/i18n/format.pipes';
import { CartStore } from '@domain/cart/cart.store';
import { cartQuote } from '@domain/orders/checkout.store';
import { Reveal } from '@shared/motion/reveal';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { QuantityStepper } from '@shared/ui/quantity-stepper/quantity-stepper';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { CartTotals } from '../components/cart-totals/cart-totals';
import { ProductLine } from '../components/product-line/product-line';
import { ShopActions } from '../shop-actions';

@Component({
  selector: 'app-cart',
  imports: [
    CartTotals,
    EmptyState,
    ErrorState,
    MoneyPipe,
    PageHeader,
    ProductLine,
    QuantityStepper,
    Reveal,
    RouterLink,
    Skeleton,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cart.html',
  styleUrl: './cart.scss',
})
export class Cart {
  protected readonly cart = inject(CartStore);
  protected readonly actions = inject(ShopActions);
  protected readonly quote = cartQuote();
  private readonly confirm = inject(ConfirmService);
  private readonly transloco = inject(TranslocoService);

  protected async clear(): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: this.transloco.translate('cart.clearTitle'),
      message: this.transloco.translate('cart.clearBody'),
      confirmLabel: this.transloco.translate('cart.clear'),
      destructive: true,
    });
    if (confirmed) this.cart.clear();
  }
}
