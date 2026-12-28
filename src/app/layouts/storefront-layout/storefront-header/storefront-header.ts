import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { CartStore } from '@domain/cart/cart.store';
import { WishlistStore } from '@domain/wishlist/wishlist.store';
import { CartTarget } from '@shared/motion/cart-flight';
import { Brand } from '@shared/ui/brand/brand';
import { LanguageToggle } from '@shared/ui/language-toggle/language-toggle';
import { PreferencesMenu } from '@shared/ui/preferences-menu/preferences-menu';
import { ThemeToggle } from '@shared/ui/theme-toggle/theme-toggle';
import { NavItem } from '../../nav-item.model';
import { CountLink } from './count-link/count-link';

const LINKS: readonly NavItem[] = [
  { label: 'nav.home', path: '/shop', icon: 'bi-house', exact: true },
  { label: 'nav.products', path: '/shop/products', icon: 'bi-grid' },
  { label: 'nav.categories', path: '/shop/categories', icon: 'bi-tags' },
  { label: 'nav.orders', path: '/shop/orders', icon: 'bi-receipt' },
];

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
  private readonly router = inject(Router);
  protected readonly cart = inject(CartStore);
  protected readonly wishlist = inject(WishlistStore);

  protected readonly links = LINKS;
  protected readonly menuOpen = signal(false);
  private readonly menuButton = viewChild.required<ElementRef<HTMLButtonElement>>('menuButton');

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
