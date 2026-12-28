# Halden

**[Live demo](https://halden.ahmedayf43.workers.dev)**

An e-commerce storefront and an admin dashboard in one Angular project, built as a portfolio demo. Both apps run on live product data from [DummyJSON](https://dummyjson.com), with no backend to set up.

![Halden storefront homepage](docs/storefront.png)

![Halden admin dashboard](docs/dashboard.png)

## Features

**Storefront**

- Animated homepage: a hero that follows the pointer, a moving category ribbon, top-rated products, deals, and suggestions based on your cart and wishlist
- Product search, category filter, sorting, and pagination, all kept in the URL
- Quantity controls on the product card itself, with the photo flying to the cart
- Product pages with a gallery, stock-aware quantity, reviews, and related products
- Cart and wishlist saved in the browser
- Demo checkout with form validation, an order page, and an order history

**Admin dashboard**

- Sign-in page and route guards, with a one-click demo account
- Sales overview for 7, 30, or 90 days: key figures compared with the previous period, a daily revenue chart, latest orders, and best sellers
- Live alert when an order is placed, even from another tab
- Quick search with Ctrl+K for pages, orders, and products
- Sidebar with live counts, shortcuts to filtered lists, and today's sales. Drag its edge to any width or down to the icons; the size is remembered. While collapsed, it opens on hover or keyboard focus
- Orders: search, status filter, pagination, details, and status changes from pending to delivered
- Sortable product table with server-side pagination and a quick preview
- Full product records, category figures, and stock alerts

**Both**

- English and Arabic, with a full right-to-left layout
- Light and dark themes
- "Try it in your brand color": pick any color and the whole site follows, darkened if needed to stay readable
- Pagination with real links, a page field, and a choice of page size, all kept in the URL
- Loading, empty, and error states with retry
- Responsive layouts, keyboard support, and reduced-motion support

## Technology

- Angular 21: standalone components, signals, zoneless change detection, lazy-loaded routes
- TypeScript in strict mode
- RxJS for HTTP requests and search
- Bootstrap 5.3, Bootstrap Icons, and SCSS
- Transloco for translations, and the browser's `Intl` for numbers, dates, and plurals
- Vitest and Playwright

The charts and animations are written for this project with SVG, CSS, and the View Transitions API. There is no chart or animation library.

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

## Checks

| Command                | What it does                                                               |
| ---------------------- | -------------------------------------------------------------------------- |
| `npm run lint`         | Code rules, layer boundaries, and matching translations                    |
| `npm run format:check` | Formatting                                                                 |
| `npm test`             | Unit tests: totals, cart, orders, sales report, chart, sign-in, saved data |
| `npm run e2e`          | Browser tests against the production build (run `npm run build` first)     |

GitHub Actions runs all of them on every push. The browser tests use a stand-in for DummyJSON and Microsoft Edge on Windows. On other systems, run `npx playwright install chromium` once.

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
e2e/               Browser tests
tools/             Build and lint helpers
src/
  i18n/            English and Arabic texts
  styles/          Bootstrap theme, design tokens, global styles
  app/
    core/          App-wide services with no business rules: HTTP, i18n, theme, motion, storage, SEO
    domain/        Business rules and data: catalog, cart, wishlist, orders, auth
    shared/        Reusable components, directives, and pipes
    layouts/       Storefront and admin shells
    features/      Pages: storefront, admin, login, not-found
```

Imports point one way: features and layouts use `shared`, which uses `domain`, which uses `core`. ESLint fails the build when a file breaks this, and when a component has an inline template or inline styles.

- `ProductsService` is the only place that calls the API. It shares and caches requests that several pages need.
- `loadable()` turns a request into a signal with loading, error, and ready states. It cancels outdated requests.
- `CartStore`, `WishlistStore`, and `OrdersStore` hold their state in signals and save it to `localStorage`.
- `AdminOrdersStore` combines orders placed in the browser with the sample orders.
- `AuthStore` holds the admin session in `sessionStorage`, and `authGuard` checks it on every admin navigation.
- `salesReport()` turns orders into the figures on the overview. It is a plain function, so it is tested without Angular.
- `ThemeStore` sets one color, `--app-brand`. Every other brand shade is mixed from it in CSS.
- `public/boot.js` applies the saved language, theme, and brand color before the first paint.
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

## Security

- `public/_headers` sends a strict Content Security Policy with no inline scripts and with Trusted Types, along with HSTS, `nosniff`, and framing protection.
- Fonts are served from the site itself. The only outside host is DummyJSON.
- Everything read from `localStorage` and the URL is checked before use.
- `e2e/security.spec.ts` covers script injection, edited saved data, bypassing sign-in, and redirects to other sites.

These protect the visitor's browser. They do not replace a server: see the limitations below.

## Deployment

The build is a static site, so any static host works. The live demo runs on Cloudflare Workers, configured in `wrangler.jsonc`.

On any other host, set the headers from `public/_headers` in that host's own format if it does not read the file, and send unknown paths to `index.html`; otherwise refreshing a nested page returns a 404. If the site lives in a subfolder, build with `npm run build -- --base-href /your-folder/`.

If you deploy to another domain, update the `og:image` URL in `src/index.html`.

## Demo limitations

- There is no backend or database. The cart, wishlist, orders, and status changes are saved in `localStorage`, so they stay in one browser and disappear when its site data is cleared.
- Checkout places a test order. Nothing is charged or delivered, and it never asks for card details.
- Orders marked Sample, and their customers, are made up. DummyJSON provides the products.
- Sign-in uses a public DummyJSON test account (`emilys` / `emilyspass`). The guard only controls what the app shows; a real product would also check access on the server.
- Product names, descriptions, and reviews stay in English, because DummyJSON has no Arabic. Categories and delivery terms are translated.
- Products are read-only, because DummyJSON does not save changes.
- DummyJSON cannot search inside a category, so that combination is filtered in the browser.
- Pages depend on DummyJSON being available.
