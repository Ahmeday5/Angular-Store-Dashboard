import { Routes } from '@angular/router';
import { AdminLayout } from '@layouts/admin-layout/admin-layout';

const routes: Routes = [
  {
    path: '',
    component: AdminLayout,
    data: { breadcrumb: 'common.admin' },
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'titles.overview',
        data: { breadcrumb: 'admin.nav.overview' },
        loadComponent: () => import('./dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'products',
        data: { breadcrumb: 'admin.nav.products' },
        children: [
          {
            path: '',
            title: 'titles.manageProducts',
            loadComponent: () => import('./products/admin-products').then((m) => m.AdminProducts),
          },
          {
            path: ':id',
            title: 'titles.manageProduct',
            data: { breadcrumb: 'admin.nav.productDetails' },
            loadComponent: () =>
              import('./product-detail/admin-product-detail').then((m) => m.AdminProductDetail),
          },
        ],
      },
      {
        path: 'orders',
        data: { breadcrumb: 'admin.nav.orders' },
        children: [
          {
            path: '',
            title: 'titles.manageOrders',
            loadComponent: () => import('./orders/admin-orders').then((m) => m.AdminOrders),
          },
          {
            path: ':id',
            title: 'titles.manageOrder',
            data: { breadcrumb: 'admin.nav.orderDetails' },
            loadComponent: () =>
              import('./order-detail/admin-order-detail').then((m) => m.AdminOrderDetail),
          },
        ],
      },
      {
        path: 'categories',
        title: 'titles.manageCategories',
        data: { breadcrumb: 'admin.nav.categories' },
        loadComponent: () => import('./categories/admin-categories').then((m) => m.AdminCategories),
      },
    ],
  },
];

export default routes;
