# Halden

**[Live demo](https://halden.ahmedayf43.workers.dev)**

An e-commerce storefront and an admin dashboard in one Angular project, built as a portfolio demo. Both apps run on live product data from [DummyJSON](https://dummyjson.com), with no backend to set up.

![Halden storefront homepage](docs/storefront.png)

![Halden admin dashboard](docs/dashboard.png)

## Features

**Storefront**

- Homepage with top-rated products, categories, deals, and suggestions based on your cart and wishlist
- Product search, category filter, sorting, and pagination, all kept in the URL
- Product pages with a gallery, stock-aware quantity, reviews, and related products
- Cart and wishlist saved in the browser
- Demo checkout with form validation, an order page, and an order history

**Admin dashboard**

- Sign-in page and route guards, with a one-click demo account
- Orders: search, status filter, pagination, details, and status changes from pending to delivered
- Catalogue overview: totals, category and rating distribution, stock health, and newest products
- Sortable product table with server-side pagination and a quick preview
- Full product records and category figures
- Stock alerts, light and dark themes, and a collapsible sidebar

**Both**

- Loading, empty, and error states with retry
- Responsive layouts, keyboard support, and reduced-motion support

## Technology

- Angular 21: standalone components, signals, zoneless change detection, lazy-loaded routes
- TypeScript in strict mode
- RxJS for HTTP requests and search
- Bootstrap 5.3, Bootstrap Icons, and SCSS

The charts are plain HTML and CSS, with no chart library.

## Getting started

You need Node.js 20.19+, 22.12+, or 24+.

```bash
npm install
npm start
```

Open http://localhost:4200 in your browser.

For a production build, run:

```bash
npm run build
```

The static site is written to `dist/halden/browser`.

## Routes

| Storefront          | Page                       |
| ------------------- | -------------------------- |
| `/shop`             | Homepage (`/` leads here)  |
| `/shop/products`    | Search and browse products |
| `/shop/product/:id` | Product details            |
| `/shop/categories`  | All categories             |
| `/shop/cart`        | Cart                       |
| `/shop/checkout`    | Checkout                   |
| `/shop/orders`      | Your orders                |
| `/shop/orders/:id`  | Order details              |
| `/shop/wishlist`    | Wishlist                   |

| Admin                 | Page                |
| --------------------- | ------------------- |
| `/admin/dashboard`    | Overview            |
| `/admin/orders`       | Order table         |
| `/admin/orders/:id`   | Order details       |
| `/admin/products`     | Product table       |
| `/admin/products/:id` | Full product record |
| `/admin/categories`   | Category figures    |

`/login` is the admin sign-in page. Admin pages lead there when there is no session.

Any other address shows a not-found page.

## Architecture

```text
src/
  styles/          Bootstrap theme, design tokens, shared styles
  app/
    core/          Models, API service, cart and wishlist stores, utilities
    shared/        Reusable components, directives, and pipes
    layouts/       Storefront and admin shells
    features/
      products/    List behavior shared by both apps
      storefront/  Customer pages
      admin/       Dashboard pages
```

- `ProductsService` is the only place that calls the API. It shares and caches requests that several pages need.
- `loadable()` turns a request into a signal with loading, error, and ready states. It cancels outdated requests.
- `CartStore`, `WishlistStore`, and `OrdersStore` hold their state in signals and save it to `localStorage`.
- `AdminOrdersStore` combines orders placed in the browser with the sample orders.
- `AuthStore` holds the admin session in `sessionStorage`, and `authGuard` checks it on every admin navigation.
- `ProductListPage` holds the search, filter, sort, and paging logic used by both product lists.

## API

Products and the demo sign-in come from [DummyJSON](https://dummyjson.com/docs). It needs no key.

| Request                         | Used for                            |
| ------------------------------- | ----------------------------------- |
| `GET /products`                 | Product lists and catalogue figures |
| `GET /products/search?q=`       | Search                              |
| `GET /products/categories`      | Category list                       |
| `GET /products/category/{slug}` | Category filter                     |
| `GET /products/{id}`            | Product details                     |
| `POST /auth/login`              | Admin sign-in                       |
| `GET /auth/me`                  | Name and role of the signed-in user |

## Deployment

The build is a static site, so any static host works. The live demo runs on Cloudflare Workers, configured in `wrangler.jsonc`.

On any other host, send unknown paths to `index.html`; otherwise refreshing a nested page returns a 404. If the site lives in a subfolder, build with `npm run build -- --base-href /your-folder/`.

If you deploy to another domain, update the `og:image` URL in `src/index.html`.

## Demo limitations

- There is no backend or database. The cart, wishlist, orders, and status changes are saved in `localStorage`, so they stay in one browser and disappear when its site data is cleared.
- Checkout places a test order. Nothing is charged or delivered, and it never asks for card details.
- Orders marked Sample, and their customers, are made up. DummyJSON provides the products.
- Sign-in uses a public DummyJSON test account (`emilys` / `emilyspass`). The guard only controls what the app shows; a real product would also check access on the server.
- Products are read-only, because DummyJSON does not save changes.
- DummyJSON cannot search inside a category, so that combination is filtered in the browser.
- Pages depend on DummyJSON being available.
