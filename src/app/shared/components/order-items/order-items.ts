import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Order } from '../../../core/models/order.model';
import { ImageFallback } from '../../directives/image-fallback';

/** The products in an order, with its totals. */
@Component({
  selector: 'app-order-items',
  imports: [CurrencyPipe, ImageFallback, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block' },
  template: `
    <ul class="list-unstyled mb-0">
      @for (line of order().lines; track line.productId) {
        <li class="d-flex align-items-center gap-3 border-bottom py-3">
          <span class="thumb product-media ratio ratio-1x1 rounded overflow-hidden flex-shrink-0">
            <img appImageFallback [src]="line.thumbnail" alt="" loading="lazy" />
          </span>
          <span class="me-auto">
            <a class="fw-semibold text-reset" [routerLink]="[productPath(), line.productId]">{{
              line.title
            }}</a>
            <span class="d-block small text-secondary tabular"
              >{{ line.price | currency }} × {{ line.quantity }}</span
            >
          </span>
          <span class="fw-semibold tabular">{{ line.price * line.quantity | currency }}</span>
        </li>
      }
    </ul>
    <dl class="tabular pt-3 mb-0">
      @if (savings() >= 0.01) {
        <div class="d-flex justify-content-between mb-2">
          <dt class="fw-normal">Subtotal</dt>
          <dd class="mb-0">{{ order().subtotal | currency }}</dd>
        </div>
        <div class="d-flex justify-content-between text-success mb-2">
          <dt class="fw-normal">Discounts</dt>
          <dd class="mb-0">−{{ savings() | currency }}</dd>
        </div>
      }
      <div class="d-flex justify-content-between fs-5 fw-semibold">
        <dt>Total</dt>
        <dd class="mb-0">{{ order().total | currency }}</dd>
      </div>
    </dl>
  `,
  styles: `
    .thumb {
      width: 3.5rem;
    }
  `,
})
export class OrderItems {
  readonly order = input.required<Order>();
  /** Where product links lead, e.g. `/shop/product`. */
  readonly productPath = input.required<string>();

  protected readonly savings = computed(() => this.order().subtotal - this.order().total);
}
