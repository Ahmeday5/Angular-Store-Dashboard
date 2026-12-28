import { Routes } from '@angular/router';
import { AdminLayout } from '../../layouts/admin-layout/admin-layout';

const routes: Routes = [
  {
    path: '',
    component: AdminLayout,
    data: { breadcrumb: 'Admin' },
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Overview',
        data: { breadcrumb: 'Overview' },
        loadComponent: () => import('./dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'products',
        data: { breadcrumb: 'Products' },
        children: [
          {
            path: '',
            title: 'Manage products',
            loadComponent: () => import('./products/admin-products').then((m) => m.AdminProducts),
          },
          {
            path: ':id',
            title: 'Manage product',
            data: { breadcrumb: 'Product details' },
            loadComponent: () =>
              import('./product-detail/admin-product-detail').then((m) => m.AdminProductDetail),
          },
        ],
      },
      {
        path: 'orders',
        data: { breadcrumb: 'Orders' },
        children: [
          {
            path: '',
            title: 'Manage orders',
            loadComponent: () => import('./orders/admin-orders').then((m) => m.AdminOrders),
          },
          {
            path: ':id',
            title: 'Manage order',
            data: { breadcrumb: 'Order details' },
            loadComponent: () =>
              import('./order-detail/admin-order-detail').then((m) => m.AdminOrderDetail),
          },
        ],
      },
      {
        path: 'categories',
        title: 'Manage categories',
        data: { breadcrumb: 'Categories' },
        loadComponent: () => import('./categories/admin-categories').then((m) => m.AdminCategories),
      },
    ],
  },
];

export default routes;
