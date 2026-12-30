import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { AuthStore } from '@domain/auth/auth.store';
import { CartStore } from '@domain/cart/cart.store';
import { WishlistStore } from '@domain/wishlist/wishlist.store';
import { CartDrawerStore } from '@shared/cart/cart-drawer.store';
import { CartTarget } from '@shared/motion/cart-flight';
import { Brand } from '@shared/ui/brand/brand';
import { LanguageToggle } from '@shared/ui/language-toggle/language-toggle';
import { PreferencesMenu } from '@shared/ui/preferences-menu/preferences-menu';
import { ThemeToggle } from '@shared/ui/theme-toggle/theme-toggle';
import { NavItem } from '../../nav-item.model';
import { CountLink } from './count-link/count-link';
import { SearchBox } from './search-box/search-box';

const LINKS: readonly NavItem[] = [
  { label: 'nav.home', path: '/shop', icon: 'bi-house', exact: true },
  { label: 'nav.products', path: '/shop/products', icon: 'bi-grid' },
  { label: 'nav.categories', path: '/shop/categories', icon: 'bi-tags' },
  { label: 'nav.orders', path: '/shop/orders', icon: 'bi-receipt' },
];
/** An icon beside the cart on wider screens. */
const ACCOUNT: NavItem = { label: 'nav.account', path: '/shop/account', icon: 'bi-person' };

@Component({
  selector: 'app-storefront-header',
  imports: [
    Brand,
    CartTarget,
    CountLink,
    LanguageToggle,
    PreferencesMenu,
    RouterLink,
    RouterLinkActive,
    SearchBox,
    ThemeToggle,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './storefront-header.html',
  styleUrl: './storefront-header.scss',
  host: {
    class: 'd-block sticky-top bg-body border-bottom',
    '(document:keydown.escape)': 'dismissMenu()',
  },
})
export class StorefrontHeader {
  protected readonly auth = inject(AuthStore);
  protected readonly drawer = inject(CartDrawerStore);
  protected readonly cart = inject(CartStore);
  protected readonly wishlist = inject(WishlistStore);

  protected readonly links = LINKS;
  protected readonly mobileLinks = [...LINKS, ACCOUNT];
  protected readonly menuOpen = signal(false);
  private readonly menuButton = viewChild.required<ElementRef<HTMLButtonElement>>('menuButton');

  constructor() {
    void this.auth.ready();
  }

  /** Focus goes back to the button, since the focused link may be about to hide. */
  protected dismissMenu(): void {
    if (!this.menuOpen()) return;
    this.menuOpen.set(false);
    this.menuButton().nativeElement.focus();
  }
}
