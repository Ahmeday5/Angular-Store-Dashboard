import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { CartStore } from '../../core/state/cart.store';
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
        data: {
          description:
            'Furniture, fashion, tech and groceries in one demo store. See top-rated products and current deals.',
        },
        loadComponent: () => import('./home/home').then((m) => m.Home),
      },
      {
        path: 'products',
        title: 'Products',
        data: { description: 'Search, filter and sort every product in the Halden demo store.' },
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
        data: { description: 'Browse the Halden demo store by category.' },
        loadComponent: () => import('./categories/categories').then((m) => m.Categories),
      },
      {
        path: 'cart',
        title: 'Cart',
        loadComponent: () => import('./cart/cart').then((m) => m.Cart),
      },
      {
        path: 'checkout',
        title: 'Checkout',
        canActivate: [
          () => inject(CartStore).count() > 0 || inject(Router).createUrlTree(['/shop/cart']),
        ],
        loadComponent: () => import('./checkout/checkout').then((m) => m.Checkout),
      },
      {
        path: 'orders',
        title: 'Your orders',
        loadComponent: () => import('./orders/orders').then((m) => m.Orders),
      },
      {
        path: 'orders/:id',
        title: 'Your order',
        loadComponent: () => import('./order-detail/order-detail').then((m) => m.OrderDetail),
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
