import { Routes } from '@angular/router';
import { StorefrontLayout } from '../../layouts/storefront-layout/storefront-layout';

const routes: Routes = [
  {
    path: '',
    component: StorefrontLayout,
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Shop',
        loadComponent: () => import('./home/home').then((m) => m.Home),
      },
      {
        path: 'products',
        title: 'Products',
        loadComponent: () => import('./products/products').then((m) => m.Products),
      },
      {
        path: 'product/:id',
        title: 'Product',
        loadComponent: () => import('./product-detail/product-detail').then((m) => m.ProductDetail),
      },
      {
        path: 'categories',
        title: 'Categories',
        loadComponent: () => import('./categories/categories').then((m) => m.Categories),
      },
      {
        path: 'cart',
        title: 'Cart',
        loadComponent: () => import('./cart/cart').then((m) => m.Cart),
      },
      {
        path: 'wishlist',
        title: 'Wishlist',
        loadComponent: () => import('./wishlist/wishlist').then((m) => m.Wishlist),
      },
    ],
  },
];

export default routes;
