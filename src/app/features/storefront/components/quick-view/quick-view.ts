import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { loadable } from '@core/http/loadable';
import { NumberPipe } from '@core/i18n/format.pipes';
import { ProductSummary } from '@domain/catalog/product.model';
import { ProductsService } from '@domain/catalog/products.service';
import { Price } from '@shared/catalog/price/price';
import { ProductGallery } from '@shared/catalog/product-gallery/product-gallery';
import { QuantityStepper } from '@shared/ui/quantity-stepper/quantity-stepper';
import { Rating } from '@shared/ui/rating/rating';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { ShopActions } from '../../shop-actions';

/** A product in a dialog over the list, as soon as it is rendered. Remove it on `closed`. */
@Component({
  selector: 'app-quick-view',
  imports: [
    NumberPipe,
    Price,
    ProductGallery,
    QuantityStepper,
    Rating,
    RouterLink,
    Skeleton,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './quick-view.html',
  styleUrl: './quick-view.scss',
  host: { '(click)': 'closeOnBackdrop($event)' },
})
export class QuickView {
  private readonly catalog = inject(ProductsService);
  private readonly actions = inject(ShopActions);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  readonly product = input.required<ProductSummary>();
  readonly closed = output<void>();

  /** The card already knows the rest, so only the photos and description are waited for. */
  protected readonly details = loadable(
    computed(() => this.product().id),
    (id) => this.catalog.getProduct(id),
  );
  protected readonly quantity = signal(1);

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  protected add(): void {
    const { product, quantity } = { product: this.product(), quantity: this.quantity() };
    // Closed first: the side cart takes its place.
    this.dialog().nativeElement.close();
    this.actions.addToCart(product, quantity);
  }

  protected closeOnBackdrop(event: Event): void {
    const dialog = this.dialog().nativeElement;
    if (event.target === dialog) dialog.close();
  }
}
