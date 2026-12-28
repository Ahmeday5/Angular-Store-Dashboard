import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { NavItem } from '../../../core/models/nav-item.model';
import { CartStore } from '../../../core/state/cart.store';
import { WishlistStore } from '../../../core/state/wishlist.store';
import { Brand } from '../../../shared/components/brand/brand';

@Component({
  selector: 'app-storefront-header',
  imports: [Brand, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './storefront-header.html',
  styleUrl: './storefront-header.scss',
  host: {
    class: 'd-block sticky-top bg-white border-bottom',
    '(document:keydown.escape)': 'dismissMenu()',
  },
})
export class StorefrontHeader {
  private readonly router = inject(Router);
  private readonly cart = inject(CartStore);
  private readonly wishlist = inject(WishlistStore);

  protected readonly menuOpen = signal(false);
  private readonly menuButton = viewChild.required<ElementRef<HTMLButtonElement>>('menuButton');

  protected readonly browseLinks: readonly NavItem[] = [
    { label: 'Home', path: '/shop', icon: 'bi-house', exact: true },
    { label: 'Products', path: '/shop/products', icon: 'bi-grid' },
    { label: 'Categories', path: '/shop/categories', icon: 'bi-tags' },
    { label: 'Orders', path: '/shop/orders', icon: 'bi-receipt' },
  ];

  protected readonly savedLinks = [
    { label: 'Wishlist', path: '/shop/wishlist', icon: 'bi-heart', count: this.wishlist.count },
    { label: 'Cart', path: '/shop/cart', icon: 'bi-bag', count: this.cart.count },
  ];

  /** Focus goes back to the button, since the focused link may be about to hide. */
  protected dismissMenu(): void {
    if (!this.menuOpen()) return;
    this.menuOpen.set(false);
    this.menuButton().nativeElement.focus();
  }

  protected search(event: Event, field: HTMLInputElement): void {
    event.preventDefault();
    const q = field.value.trim();
    field.value = '';
    field.blur();
    this.menuOpen.set(false);
    void this.router.navigate(['/shop/products'], { queryParams: { q: q || null } });
  }
}
