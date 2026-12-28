import { Params } from '@angular/router';
import { ORDER_STATUSES, OrderStatus } from '@domain/orders/order.model';
import { NavItem } from '../nav-item.model';

/** Live figures shown next to links. */
export type AdminCount = OrderStatus | 'lowStock';

export interface AdminShortcut {
  /** Translation key. */
  label: string;
  queryParams: Params;
  count?: AdminCount;
}

export interface AdminLink extends NavItem {
  /** What needs attention there. */
  badge?: AdminCount;
  /** Filtered views of the same page. */
  shortcuts?: readonly AdminShortcut[];
}

export interface AdminSection {
  /** Translation key. */
  label: string;
  links: readonly AdminLink[];
}

export const ADMIN_SECTIONS: readonly AdminSection[] = [
  {
    label: 'admin.nav.sales',
    links: [
      { label: 'admin.nav.overview', path: '/admin/dashboard', icon: 'bi-bar-chart' },
      {
        label: 'admin.nav.orders',
        path: '/admin/orders',
        icon: 'bi-receipt',
        badge: 'pending',
        shortcuts: ORDER_STATUSES.map((status) => ({
          label: `orders.status.${status}`,
          queryParams: { status },
          count: status,
        })),
      },
    ],
  },
  {
    label: 'admin.nav.catalogue',
    links: [
      {
        label: 'admin.nav.products',
        path: '/admin/products',
        icon: 'bi-box-seam',
        shortcuts: [
          {
            label: 'admin.nav.lowStock',
            queryParams: { sort: 'stock-asc' },
            count: 'lowStock',
          },
          { label: 'products.sorts.rating', queryParams: { sort: 'rating-desc' } },
          { label: 'products.sorts.discount', queryParams: { sort: 'discount-desc' } },
        ],
      },
      { label: 'admin.nav.categories', path: '/admin/categories', icon: 'bi-tags' },
    ],
  },
];

export const ADMIN_LINKS: readonly AdminLink[] = ADMIN_SECTIONS.flatMap(({ links }) => links);
