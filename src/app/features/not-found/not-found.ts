import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Brand } from '../../shared/components/brand/brand';

@Component({
  selector: 'app-not-found',
  imports: [Brand, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container min-vh-100 d-flex flex-column py-4">
      <app-brand link="/shop" />
      <main class="my-auto py-5">
        <p class="display-1 text-primary mb-3">404</p>
        <h1>We can't find that page</h1>
        <p class="lead text-secondary mb-4">
          The link may be out of date, or the address may have a typo.
        </p>
        <div class="d-flex flex-wrap gap-2">
          <a class="btn btn-primary" routerLink="/shop">Go to the shop</a>
          <a class="btn btn-outline-primary" routerLink="/shop/products">Browse products</a>
        </div>
      </main>
    </div>
  `,
})
export class NotFound {}
