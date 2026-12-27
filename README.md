# Halden

A portfolio demo with two connected apps in one Angular project: a customer storefront (`/shop`) and an admin dashboard (`/admin`). Product data comes from [DummyJSON](https://dummyjson.com); there is no backend.

Built with Angular 21 (standalone, zoneless, signals), Bootstrap 5.3, and SCSS.

```bash
npm install
npm start        # http://localhost:4200
npm run build
```

## Structure

```text
src/
  styles/            Bootstrap theme, design tokens, base and shared styles
  app/
    core/            Models, app-wide services, HTTP interceptors
    shared/          Reusable presentational components
    layouts/         Storefront and admin shells
    features/        Lazy-loaded storefront and admin routes and pages
```

To change the look, edit `src/styles/_theme.scss`. Its values feed Bootstrap's own variables, so utilities and components follow automatically.
