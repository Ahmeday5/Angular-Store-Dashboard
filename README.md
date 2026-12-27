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

**Admin dashboard**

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
| `/shop/wishlist`    | Wishlist                   |

| Admin                 | Page                |
| --------------------- | ------------------- |
| `/admin/dashboard`    | Overview            |
| `/admin/products`     | Product table       |
| `/admin/products/:id` | Full product record |
| `/admin/categories`   | Category figures    |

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
- `CartStore` and `WishlistStore` hold their state in signals and save it to `localStorage`.
- `ProductListPage` holds the search, filter, sort, and paging logic used by both product lists.

## API

Data comes from the [DummyJSON products API](https://dummyjson.com/docs/products). It needs no key.

| Request                         | Used for                            |
| ------------------------------- | ----------------------------------- |
| `GET /products`                 | Product lists and catalogue figures |
| `GET /products/search?q=`       | Search                              |
| `GET /products/categories`      | Category list                       |
| `GET /products/category/{slug}` | Category filter                     |
| `GET /products/{id}`            | Product details                     |

## Deployment

The build is a static site, so any static host works. Settings for three are included:

- **Vercel:** `vercel.json`
- **Netlify:** `netlify.toml`
- **Cloudflare Workers:** `wrangler.jsonc`

On any other host, send unknown paths to `index.html`; otherwise refreshing a nested page returns a 404. If the site lives in a subfolder, build with `npm run build -- --base-href /your-folder/`.

If you deploy to another domain, update the `og:image` URL in `src/index.html`.

## Demo limitations

- There is no checkout or payment.
- The admin area is read-only and has no sign-in. DummyJSON does not save changes.
- The cart and wishlist stay in one browser and are not linked to an account.
- DummyJSON cannot search inside a category, so that combination is filtered in the browser.
- Pages depend on DummyJSON being available.
