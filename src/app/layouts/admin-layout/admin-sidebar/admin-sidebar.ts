import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { filter, map } from 'rxjs';
import { loadable } from '@core/http/loadable';
import { NumberPipe } from '@core/i18n/format.pipes';
import { ProductsService } from '@domain/catalog/products.service';
import { stockLevel } from '@domain/catalog/stock';
import { AdminOrdersStore } from '@domain/orders/admin-orders.store';
import { Brand } from '@shared/ui/brand/brand';
import { ADMIN_LINKS, ADMIN_SECTIONS, AdminCount } from '../admin-links';
import { AdminProfile } from '../admin-profile/admin-profile';
import { SalesToday } from '../sales-today/sales-today';
import { SidebarStore } from '../sidebar.store';

/**
 * Admin navigation with live counts. While collapsed it opens over the page for as long as the
 * mouse or keyboard focus is inside.
 */
@Component({
  selector: 'app-admin-sidebar',
  imports: [
    AdminProfile,
    Brand,
    NumberPipe,
    RouterLink,
    RouterLinkActive,
    SalesToday,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-sidebar.html',
  styleUrl: './admin-sidebar.scss',
  host: {
    '[class.compact]': 'compact()',
    '[class.peeking]': 'state.collapsed() && !compact()',
    '(pointerenter)': "peeking.set($event.pointerType === 'mouse')",
    '(pointerleave)': 'peeking.set(false)',
    '(focusin)': 'peekOnKeyboardFocus($event)',
    '(focusout)': 'peeking.set(false)',
  },
})
export class AdminSidebar {
  private readonly router = inject(Router);
  private readonly orders = inject(AdminOrdersStore);
  private readonly catalog = inject(ProductsService);
  protected readonly state = inject(SidebarStore);

  /** Whether it may open over the page while collapsed. */
  readonly canPeek = input(true);
  /** A link was followed, so a drawer holding the sidebar can close. */
  readonly navigated = output();

  protected readonly sections = ADMIN_SECTIONS;

  protected readonly peeking = signal(false);
  protected readonly compact = computed(
    () => this.state.collapsed() && !(this.peeking() && this.canPeek()),
  );

  private readonly products = loadable(signal(null), () => this.catalog.getAllProducts());

  protected readonly counts = computed(() => {
    const counts = new Map<AdminCount, number>();
    const orders = this.orders.state();
    if (orders.status === 'ready') {
      for (const { status } of orders.data) counts.set(status, (counts.get(status) ?? 0) + 1);
    }
    const products = this.products.state();
    if (products.status === 'ready') {
      const low = products.data.filter(({ stock }) => stockLevel(stock) !== 'healthy');
      counts.set('lowStock', low.length);
    }
    return counts;
  });

  /** The link whose page is open. */
  private readonly activePath = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => pathOf(event.urlAfterRedirects)),
    ),
    { initialValue: pathOf(this.router.url) },
  );
  /** The link whose shortcuts are unfolded. It follows the page until the visitor picks another. */
  protected readonly openPath = linkedSignal(() => this.activePath());

  protected toggleShortcuts(path: string): void {
    this.openPath.update((open) => (open === path ? undefined : path));
  }

  protected peekOnKeyboardFocus({ target }: FocusEvent): void {
    if ((target as Element).matches(':focus-visible')) this.peeking.set(true);
  }
}

function pathOf(url: string): string | undefined {
  return ADMIN_LINKS.find(({ path }) => url.startsWith(path))?.path;
}
