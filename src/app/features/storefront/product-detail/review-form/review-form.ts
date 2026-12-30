import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { ToastService } from '@core/feedback/toast.service';
import { messageKeyOf } from '@core/http/api-error';
import { NumberPipe } from '@core/i18n/format.pipes';
import { AuthStore } from '@domain/auth/auth.store';
import { Product } from '@domain/catalog/product.model';
import { ProductsService } from '@domain/catalog/products.service';
import { NOT_BLANK } from '@shared/forms/patterns';

@Component({
  selector: 'app-review-form',
  imports: [NumberPipe, ReactiveFormsModule, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './review-form.html',
  styleUrl: './review-form.scss',
})
export class ReviewForm {
  private readonly catalog = inject(ProductsService);
  private readonly toasts = inject(ToastService);
  private readonly transloco = inject(TranslocoService);
  private readonly auth = inject(AuthStore);

  readonly productId = input.required<number>();
  /** Emits the product with the new review. */
  readonly posted = output<Product>();

  protected readonly account = computed(() => this.auth.account());
  // Highest first, so that hovering one can light up the ones after it with plain CSS.
  protected readonly stars = [5, 4, 3, 2, 1];
  protected readonly form = inject(NonNullableFormBuilder).group({
    rating: [0, Validators.min(1)],
    comment: ['', [Validators.required, NOT_BLANK, Validators.maxLength(1000)]],
    name: ['', [NOT_BLANK, Validators.maxLength(80)]],
  });
  protected readonly submitted = signal(false);
  protected readonly sending = signal(false);

  protected send(): void {
    this.submitted.set(true);
    const { rating, comment, name } = this.form.getRawValue();
    const unnamed = !this.account() && !name.trim();
    if (this.form.invalid || unnamed || this.sending()) return;

    this.sending.set(true);
    this.catalog
      .review(this.productId(), {
        rating,
        comment: comment.trim(),
        ...(!this.account() && { name: name.trim() }),
      })
      .subscribe({
        next: (product) => {
          this.toasts.show(this.transloco.translate('review.thanks'));
          this.posted.emit(product);
        },
        error: (error: unknown) => {
          this.sending.set(false);
          this.toasts.show(this.transloco.translate(messageKeyOf(error)), 'danger');
        },
      });
  }
}
