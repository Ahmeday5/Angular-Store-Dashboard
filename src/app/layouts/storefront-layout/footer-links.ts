interface FooterGroup {
  /** Translation key, like every label here. */
  label: string;
  links: { label: string; path: string; query?: Record<string, string> }[];
}

export const FOOTER_GROUPS: readonly FooterGroup[] = [
  {
    label: 'nav.browse',
    links: [
      { label: 'footer.allProducts', path: '/shop/products' },
      { label: 'nav.categories', path: '/shop/categories' },
    ],
  },
  {
    label: 'footer.shopBy',
    links: [
      { label: 'footer.topRated', path: '/shop/products', query: { sort: 'rating-desc' } },
      { label: 'footer.biggestDiscount', path: '/shop/products', query: { sort: 'discount-desc' } },
      { label: 'footer.lowestPrice', path: '/shop/products', query: { sort: 'price-asc' } },
    ],
  },
  {
    label: 'footer.yourItems',
    links: [
      { label: 'nav.wishlist', path: '/shop/wishlist' },
      { label: 'nav.cart', path: '/shop/cart' },
      { label: 'nav.orders', path: '/shop/orders' },
      { label: 'nav.account', path: '/shop/account' },
    ],
  },
];
