import { NavItem } from '../nav-item.model';

/** Listed in the sidebar and in quick search. */
export const ADMIN_LINKS: readonly NavItem[] = [
  { label: 'admin.nav.overview', path: '/admin/dashboard', icon: 'bi-bar-chart' },
  { label: 'admin.nav.orders', path: '/admin/orders', icon: 'bi-receipt' },
  { label: 'admin.nav.products', path: '/admin/products', icon: 'bi-box-seam' },
  { label: 'admin.nav.categories', path: '/admin/categories', icon: 'bi-tags' },
];
