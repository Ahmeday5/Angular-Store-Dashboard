# Halden

**[Live demo](https://halden.ahmedayf43.workers.dev)**

An e-commerce storefront and an admin dashboard in one Angular project, with an API and a database of their own. Built as a portfolio demo: every visitor gets a private copy of the store, so anyone can change anything without disturbing others.

![Halden storefront homepage](docs/storefront.png)

![Halden admin dashboard](docs/dashboard.png)

## Features

**Storefront**

- Animated homepage: a hero that follows the pointer, a moving category ribbon, top-rated products, deals, and suggestions based on your cart and wishlist
- A shopping assistant that suggests products for a need and a budget, in English or Arabic
- Prices in five currencies at daily rates; payment stays in US dollars
- Search with suggestions while typing, and filters for price, brand, rating, stock, and discounts, all kept in the URL
- Quick view, a comparison of up to four products, and recently viewed products
- Product pages with zoom and a full-screen gallery, sharing, reviews, and a "verified buyer" mark
- A side cart with a free-shipping bar, and quantity controls on the product card itself
- Checkout in four steps: address, shipping, payment, and review, with coupons and saved addresses
- Order tracking, cancelling, ordering again, and invoices to print or save as PDF
- Optional accounts that bring the cart, orders, and addresses to other devices

**Admin dashboard**

- Sign-in page and route guards, with one-click demo accounts for an admin, and for staff who only see orders and customers
- Sales overview for 7, 30, or 90 days, or any dates: key figures compared with the previous period, a daily revenue chart, sales by category, latest orders, and best sellers
- Live alert when an order is placed, even from another tab
- Quick search with Ctrl+K for pages, orders, and products
- Sidebar with live counts, shortcuts to filtered lists, and today's sales. Drag its edge to any width or down to the icons; the size is remembered. While collapsed, it opens on hover or keyboard focus
- Orders: search, status filter, pagination, details, and status changes from pending to delivered, one by one or many at once
- Order board: drag a card to the next status, or use its button
- Customers with their orders and spending, and coupons to add, change, and stop
- Export of orders, products, customers, and sales to a CSV file that Excel opens, following the filters in use
- Sortable product table with server-side pagination and a quick preview
- Adding, changing, and deleting products, with picture upload
- Invoices for every order
- Full product records, category figures, and stock alerts

**Both**

- English and Arabic, with a full right-to-left layout
- Light and dark themes
- A short guided tour
- Can be installed as an app; pages and products already seen open without a connection, except their photos
- "Try it in your brand color": pick any color and the whole site follows, darkened if needed to stay readable
- Pagination with real links, a page field, and a choice of page size, all kept in the URL
- Loading, empty, and error states with retry
- Responsive layouts, keyboard support, and reduced-motion support

## Technology

- Angular 21: standalone components, signals, zoneless change detection, lazy-loaded routes
- TypeScript in strict mode
- RxJS for HTTP requests and search
- Bootstrap 5.3, Bootstrap Icons, and SCSS
- Angular CDK for drag and drop, and the Angular service worker
- Transloco for translations, and the browser's `Intl` for numbers, dates, and plurals
- Hono, Zod, and a D1 database on Cloudflare Workers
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

The site is written to `dist/halden/browser`.

`npm start` runs the app and the API together. The API is on port 8787, the app passes `/api` on to it, and the database is a file in `.wrangler`; delete that folder to start again. No Cloudflare account is needed, except for the shopping assistant, whose model runs on Cloudflare.

## Checks

| Command                | What it does                                                               |
| ---------------------- | -------------------------------------------------------------------------- |
| `npm run lint`         | Code rules, layer boundaries, and matching translations                    |
| `npm run format:check` | Formatting                                                                 |
| `npm test`             | Unit tests: cart, prices, sign-in, sales report, chart, syncing tabs       |
| `npm run test:api`     | API tests, against a real local database                                   |
| `npm run e2e`          | Browser tests against the production build and API (`npm run build` first) |

GitHub Actions runs all of them on every push. The browser tests start with a new database and use Microsoft Edge on Windows. On other systems, run `npx playwright install chromium` once.

## Routes

| Storefront                 | Page                       |
| -------------------------- | -------------------------- |
| `/shop`                    | Homepage (`/` leads here)  |
| `/shop/products`           | Search and browse products |
| `/shop/product/:id`        | Product details            |
| `/shop/categories`         | All categories             |
| `/shop/cart`               | Cart                       |
| `/shop/checkout`           | Checkout                   |
| `/shop/orders`             | Your orders                |
| `/shop/orders/:id`         | Order details              |
| `/shop/orders/:id/invoice` | Invoice                    |
| `/shop/wishlist`           | Wishlist                   |
| `/shop/compare`            | Product comparison         |
| `/shop/account`            | Account and address book   |

| Admin                       | Page                |
| --------------------------- | ------------------- |
| `/admin/dashboard`          | Overview            |
| `/admin/orders`             | Order table         |
| `/admin/orders/board`       | Order board         |
| `/admin/orders/:id`         | Order details       |
| `/admin/products`           | Product table       |
| `/admin/orders/:id/invoice` | Invoice             |
| `/admin/products/:id`       | Full product record |
| `/admin/products/new`       | Add a product       |
| `/admin/products/:id/edit`  | Change a product    |
| `/admin/categories`         | Category figures    |
| `/admin/customers`          | Customers           |
| `/admin/coupons`            | Coupons             |

`/login` is the admin sign-in page. Admin pages lead there when there is no session.

Any other address shows a not-found page.

## Architecture

```text
contract/          Types shared by the app and the API
e2e/               Browser tests
server/            API and database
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

- One service per subject talks to the API: `ProductsService`, `OrdersService`, `AdminOrdersService`, `CustomersService`, `CouponsService`, and `AddressesService`. `ProductsService` shares and caches requests that several pages need.
- `loadable()` turns a request into a signal with loading, error, and ready states. It cancels outdated requests.
- `CartStore` and `WishlistStore` show changes at once and send them to the server, one after the other. If the server refuses, they go back to what it has.
- `DataChanges` tells the page and other open tabs that something changed, so lists and figures load again.
- `cartQuote()` asks the server for the totals whenever the cart, coupon, or shipping changes. The browser never decides a price.
- `AuthStore` knows who is signed in. The session itself is an `HttpOnly` cookie, and the server checks it on every request.
- `CurrencyStore` converts prices for display only. Filters, orders, and the admin area stay in dollars.
- `ngsw-config.json` says what is kept for use without a connection. The service worker runs only in production builds.
- `ThemeStore` sets one color, `--app-brand`. Every other brand shade is mixed from it in CSS.
- `public/boot.js` applies the saved language, theme, and brand color before the first paint.
- `ProductListPage` holds the search, filter, sort, and paging logic used by both product lists.

## Server

A Cloudflare Worker written in TypeScript with Hono, and a D1 database (SQLite). `contract/api.ts` describes every request and answer.

- Every visitor gets a workspace of their own. Products, coupons, and sample orders are shared until a visitor changes one; the change is saved as their own copy, so nobody sees the data of others.
- A workspace is found through an `HttpOnly` cookie, and is deleted after 30 days without a visit, or 90 with an account.
- Prices, coupons, shipping, and stock are worked out on the server. An order is one transaction, and sending it twice creates it once.
- Two demo staff accounts are public on purpose: `admin` / `demo-admin` can do everything, and `staff` / `demo-staff` can see orders and move them forward.
- Customer passwords are hashed with PBKDF2 and a secret pepper.
- Card payments are simulated and never ask for card details.
- A daily task refreshes the [exchange rates](https://www.exchangerate-api.com) and deletes expired workspaces.

The starting data is in `server/migrations`, written by `tools/build-seed.mjs`.

## Security

- `public/_headers` sends a strict Content Security Policy with no inline scripts and with Trusted Types, along with HSTS, `nosniff`, and framing protection.
- The page only talks to its own server. Product photos are the only thing loaded from another host.
- The server checks every value it receives, who may do what, and how often. Requests from other sites are refused.
- Session tokens are stored as hashes, and signing in always starts a new one.
- The service worker is registered through a Trusted Types policy of its own that allows one address.
- `e2e/security.spec.ts` and `server/test` cover script injection, edited saved data, forged sessions, reading another visitor's data, and redirects to other sites.

## Deployment

The site and the API run as one Cloudflare Worker, configured in `wrangler.jsonc`. Before the first deployment:

```bash
npx wrangler login
npx wrangler d1 create halden                      # put the id it prints in wrangler.jsonc
npx wrangler d1 migrations apply halden --remote
npx wrangler secret put PASSWORD_PEPPER            # any long random text; never change it later
npm run build
npx wrangler deploy
```

If you deploy to another domain, update the `og:image` URL in `src/index.html`.

## Demo limitations

- Checkout places a test order. Nothing is charged or delivered, and it never asks for card details.
- No email is sent, so a forgotten customer password cannot be reset.
- Orders marked Sample, and their customers, are made up. The products come from [DummyJSON](https://dummyjson.com).
- The staff accounts are public, because each visitor only manages their own copy of the store.
- Product names, descriptions, and reviews stay in English. Categories and delivery terms are translated.
