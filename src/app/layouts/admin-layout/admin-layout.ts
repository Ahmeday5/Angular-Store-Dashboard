import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  inject,
  Injector,
  signal,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { AdminSidebar } from './admin-sidebar/admin-sidebar';
import { AdminTopbar } from './admin-topbar/admin-topbar';
import { NewOrderAlerts } from './new-order-alerts';
import { SidebarResizer } from './sidebar-resizer/sidebar-resizer';
import { SidebarStore } from './sidebar.store';

/** Bootstrap's `lg` breakpoint. */
const LARGE_SCREEN = 992;

@Component({
  selector: 'app-admin-layout',
  imports: [AdminSidebar, AdminTopbar, RouterOutlet, SidebarResizer, TranslocoPipe],
  providers: [NewOrderAlerts],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.scss',
  host: {
    '[class.collapsed]': 'sidebarState.collapsed()',
    '[class.resizing]': 'resizing()',
    '[style.--sidebar-open-width]': 'sidebarState.width() + "px"',
    '(document:keydown.escape)': 'closeDrawer()',
    '(window:resize)': 'closeDrawerOnWideScreen()',
  },
})
export class AdminLayout {
  private readonly injector = inject(Injector);
  protected readonly sidebarState = inject(SidebarStore);

  /** Small screens only: from `lg` up the sidebar is always on screen. */
  protected readonly drawerOpen = signal(false);
  protected readonly resizing = signal(false);
  /** Off from the start of a drag until the pointer leaves, or collapsing would reopen it. */
  protected readonly canPeek = signal(true);
  private drawerOpener: HTMLElement | null = null;

  constructor() {
    inject(NewOrderAlerts);
  }

  protected skipTo(target: HTMLElement, event: Event): void {
    event.preventDefault();
    target.focus();
  }

  protected setResizing(resizing: boolean): void {
    this.resizing.set(resizing);
    if (resizing) this.canPeek.set(false);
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
