import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { CartStore } from '@domain/cart/cart.store';
import { StorefrontLayout } from '@layouts/storefront-layout/storefront-layout';

const routes: Routes = [
  {
    path: '',
    component: StorefrontLayout,
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'titles.home',
        data: {
          description: 'seo.home',
        },
        loadComponent: () => import('./home/home').then((m) => m.Home),
      },
      {
        path: 'products',
        title: 'titles.products',
        data: { description: 'seo.products' },
        loadComponent: () => import('./products/products').then((m) => m.Products),
      },
      {
        path: 'product/:id',
        title: 'titles.product',
        loadComponent: () => import('./product-detail/product-detail').then((m) => m.ProductDetail),
      },
      {
        path: 'categories',
        title: 'titles.categories',
        data: { description: 'seo.categories' },
        loadComponent: () => import('./categories/categories').then((m) => m.Categories),
      },
      {
        path: 'cart',
        title: 'titles.cart',
        loadComponent: () => import('./cart/cart').then((m) => m.Cart),
      },
      {
        path: 'checkout',
        title: 'titles.checkout',
        canActivate: [
          () => inject(CartStore).count() > 0 || inject(Router).createUrlTree(['/shop/cart']),
        ],
        loadComponent: () => import('./checkout/checkout').then((m) => m.Checkout),
      },
      {
        path: 'orders',
        title: 'titles.orders',
        loadComponent: () => import('./orders/orders').then((m) => m.Orders),
      },
      {
        path: 'orders/:id',
        title: 'titles.order',
        loadComponent: () => import('./order-detail/order-detail').then((m) => m.OrderDetail),
      },
      {
        path: 'wishlist',
        title: 'titles.wishlist',
        loadComponent: () => import('./wishlist/wishlist').then((m) => m.Wishlist),
      },
    ],
  },
];

export default routes;
