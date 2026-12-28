import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConfirmService } from '../../../core/services/confirm.service';
import { CartStore } from '../../../core/state/cart.store';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { QuantityStepper } from '../../../shared/components/quantity-stepper/quantity-stepper';
import { CartTotals } from '../components/cart-totals/cart-totals';
import { ProductLine } from '../components/product-line/product-line';
import { ShopActions } from '../shop-actions';

@Component({
  selector: 'app-cart',
  imports: [
    CartTotals,
    CurrencyPipe,
    EmptyState,
    PageHeader,
    ProductLine,
    QuantityStepper,
    RouterLink,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cart.html',
  styleUrl: './cart.scss',
})
export class Cart {
  protected readonly cart = inject(CartStore);
  protected readonly actions = inject(ShopActions);
  private readonly confirm = inject(ConfirmService);

  protected async clear(): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Empty your cart?',
      message: 'Every item will be removed. This cannot be undone.',
      confirmLabel: 'Empty cart',
      destructive: true,
    });
    if (confirmed) this.cart.clear();
  }
}
