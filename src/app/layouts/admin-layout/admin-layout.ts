import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  inject,
  Injector,
  signal,
} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Brand } from '@shared/ui/brand/brand';
import { ADMIN_LINKS } from './admin-links';
import { AdminTopbar } from './admin-topbar/admin-topbar';
import { NewOrderAlerts } from './new-order-alerts';
import { SidebarStore } from './sidebar.store';

/** Bootstrap's `lg` breakpoint. */
const LARGE_SCREEN = 992;

@Component({
  selector: 'app-admin-layout',
  imports: [AdminTopbar, Brand, RouterLink, RouterLinkActive, RouterOutlet, TranslocoPipe],
  providers: [NewOrderAlerts],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.scss',
  host: {
    '[class.collapsed]': 'sidebarState.collapsed()',
    '(document:keydown.escape)': 'closeDrawer()',
    '(window:resize)': 'closeDrawerOnWideScreen()',
  },
})
export class AdminLayout {
  private readonly injector = inject(Injector);
  protected readonly sidebarState = inject(SidebarStore);

  /** Small screens only: from `lg` up the sidebar is always on screen. */
  protected readonly drawerOpen = signal(false);
  private drawerOpener: HTMLElement | null = null;

  protected readonly links = ADMIN_LINKS;

  constructor() {
    inject(NewOrderAlerts);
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
