import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  Injector,
  signal,
} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NavItem } from '../../core/models/nav-item.model';
import { AdminPreferences } from '../../core/state/admin-preferences.store';
import { Brand } from '../../shared/components/brand/brand';
import { AdminTopbar } from './admin-topbar/admin-topbar';

/** Bootstrap's `lg` breakpoint. */
const LARGE_SCREEN = 992;

@Component({
  selector: 'app-admin-layout',
  imports: [AdminTopbar, Brand, RouterLink, RouterLinkActive, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.scss',
  host: {
    '[class.collapsed]': 'preferences.sidebarCollapsed()',
    '(document:keydown.escape)': 'closeDrawer()',
    '(window:resize)': 'closeDrawerOnWideScreen()',
  },
})
export class AdminLayout {
  private readonly injector = inject(Injector);
  protected readonly preferences = inject(AdminPreferences);

  /** Small screens only: from `lg` up the sidebar is always on screen. */
  protected readonly drawerOpen = signal(false);
  private drawerOpener: HTMLElement | null = null;

  protected readonly links: readonly NavItem[] = [
    { label: 'Overview', path: '/admin/dashboard', icon: 'bi-bar-chart' },
    { label: 'Orders', path: '/admin/orders', icon: 'bi-receipt' },
    { label: 'Products', path: '/admin/products', icon: 'bi-box-seam' },
    { label: 'Categories', path: '/admin/categories', icon: 'bi-tags' },
  ];

  constructor() {
    // Set on the root element so the page background, scrollbars and toasts match. The storefront
    // is light only, so the theme is removed when the admin area closes.
    effect((onCleanup) => {
      const root = document.documentElement;
      root.dataset['bsTheme'] = this.preferences.theme();
      onCleanup(() => delete root.dataset['bsTheme']);
    });
  }

  protected skipTo(target: HTMLElement, event: Event): void {
    event.preventDefault();
    target.focus();
  }

  protected openDrawer(opener: HTMLElement, sidebar: HTMLElement): void {
    this.drawerOpener = opener;
    this.drawerOpen.set(true);
    this.focusAfterRender(sidebar);
  }

  protected closeDrawer(): void {
    if (!this.drawerOpen()) return;
    this.drawerOpen.set(false);
    if (this.drawerOpener) this.focusAfterRender(this.drawerOpener);
  }

  /** Otherwise rotating a tablet would leave the page inert with no drawer to close. */
  protected closeDrawerOnWideScreen(): void {
    if (window.innerWidth >= LARGE_SCREEN) this.drawerOpen.set(false);
  }

  /** The target is hidden or inert until the open state has rendered. */
  private focusAfterRender(element: HTMLElement): void {
    afterNextRender(() => element.focus(), { injector: this.injector });
  }
}
