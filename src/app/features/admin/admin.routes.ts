import { Routes } from '@angular/router';
import { adminGuard, adminHome } from '@domain/auth/auth.guard';
import { AdminLayout } from '@layouts/admin-layout/admin-layout';

const routes: Routes = [
  {
    path: '',
    component: AdminLayout,
    data: { breadcrumb: 'common.admin' },
    children: [
      { path: '', pathMatch: 'full', redirectTo: adminHome },
      {
        path: 'dashboard',
        title: 'titles.overview',
        canActivate: [adminGuard],
        data: { breadcrumb: 'admin.nav.overview' },
        loadComponent: () => import('./dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'products',
        canActivate: [adminGuard],
        data: { breadcrumb: 'admin.nav.products' },
        children: [
          {
            path: '',
            title: 'titles.manageProducts',
            loadComponent: () => import('./products/admin-products').then((m) => m.AdminProducts),
          },
          {
            path: 'new',
            title: 'titles.newProduct',
            data: { breadcrumb: 'admin.nav.newProduct' },
            loadComponent: () => import('./product-form/product-form').then((m) => m.ProductForm),
          },
          {
            path: ':id',
            title: 'titles.manageProduct',
            data: { breadcrumb: 'admin.nav.productDetails' },
            loadComponent: () =>
              import('./product-detail/admin-product-detail').then((m) => m.AdminProductDetail),
          },
          {
            path: ':id/edit',
            title: 'titles.editProduct',
            data: { breadcrumb: 'admin.nav.editProduct' },
            loadComponent: () => import('./product-form/product-form').then((m) => m.ProductForm),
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
            path: 'board',
            title: 'titles.orderBoard',
            data: { breadcrumb: 'admin.nav.board' },
            loadComponent: () => import('./order-board/order-board').then((m) => m.OrderBoard),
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
        path: 'customers',
        title: 'titles.manageCustomers',
        data: { breadcrumb: 'admin.nav.customers' },
        loadComponent: () => import('./customers/customers').then((m) => m.Customers),
      },
      {
        path: 'coupons',
        title: 'titles.manageCoupons',
        canActivate: [adminGuard],
        data: { breadcrumb: 'admin.nav.coupons' },
        loadComponent: () => import('./coupons/coupons').then((m) => m.Coupons),
      },
      {
        path: 'categories',
        title: 'titles.manageCategories',
        canActivate: [adminGuard],
        data: { breadcrumb: 'admin.nav.categories' },
        loadComponent: () => import('./categories/admin-categories').then((m) => m.AdminCategories),
      },
    ],
  },
  {
    path: 'orders/:id/invoice',
    title: 'titles.invoice',
    loadComponent: () => import('./order-invoice/order-invoice').then((m) => m.AdminOrderInvoice),
  },
];

export default routes;
