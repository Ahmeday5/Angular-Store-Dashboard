import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { catchError, firstValueFrom, of } from 'rxjs';
import { ToastService } from '@core/feedback/toast.service';
import { messageKeyOf } from '@core/http/api-error';
import { loadable } from '@core/http/loadable';
import { Product, ProductDraft } from '@domain/catalog/product.model';
import { ProductsService } from '@domain/catalog/products.service';
import { Price } from '@shared/catalog/price/price';
import { TermPipe } from '@shared/catalog/term.pipe';
import { NOT_BLANK } from '@shared/forms/patterns';
import { ImageFallback } from '@shared/directives/image-fallback';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { shrinkImage } from './shrink-image';

const MAX_IMAGES = 8;
const MAX_TAGS = 10;

/** The wording the store can translate. */
const WARRANTIES = [
  'No warranty',
  '1 week warranty',
  '1 month warranty',
  '3 months warranty',
  '6 months warranty',
  '1 year warranty',
  '2 year warranty',
  '3 year warranty',
  '5 year warranty',
  'Lifetime warranty',
];
const DELIVERY_TIMES = [
  'Ships overnight',
  'Ships in 1-2 business days',
  'Ships in 3-5 business days',
  'Ships in 1 week',
  'Ships in 2 weeks',
  'Ships in 1 month',
];
const RETURN_POLICIES = [
  'No return policy',
  '7 days return policy',
  '30 days return policy',
  '60 days return policy',
  '90 days return policy',
];

/** Adds a product, or changes one when the address has its id. */
@Component({
  selector: 'app-product-form',
  imports: [
    EmptyState,
    ErrorState,
    ImageFallback,
    PageHeader,
    Price,
    ReactiveFormsModule,
    RouterLink,
    Skeleton,
    TermPipe,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-form.html',
  styleUrl: './product-form.scss',
})
export class ProductForm {
  private readonly catalog = inject(ProductsService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly transloco = inject(TranslocoService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Bound from the route. Missing for a new product. */
  readonly id = input<string>();

  protected readonly product = loadable(this.id, (id) =>
    id ? this.catalog.getProduct(Number(id)) : of(null),
  );
  protected readonly categories = toSignal(
    this.catalog.getCategories().pipe(catchError(() => of([]))),
    { initialValue: [] },
  );

  protected readonly policies = [
    { name: 'warrantyInformation', label: 'admin.product.warranty', options: WARRANTIES },
    { name: 'shippingInformation', label: 'admin.product.shipping', options: DELIVERY_TIMES },
    { name: 'returnPolicy', label: 'admin.product.returns', options: RETURN_POLICIES },
  ];
  protected readonly sizes = [
    { name: 'weight', label: 'admin.product.weight' },
    { name: 'width', label: 'admin.form.width' },
    { name: 'height', label: 'admin.form.height' },
    { name: 'depth', label: 'admin.form.depth' },
  ];

  protected readonly form = inject(NonNullableFormBuilder).group({
    title: ['', [Validators.required, NOT_BLANK, Validators.maxLength(120)]],
    description: ['', [Validators.required, NOT_BLANK, Validators.maxLength(2000)]],
    category: ['', Validators.required],
    brand: ['', Validators.maxLength(60)],
    price: [0, [Validators.required, Validators.min(0.01), Validators.max(1_000_000)]],
    discountPercentage: [0, [Validators.required, Validators.min(0), Validators.max(95)]],
    stock: [
      0,
      [
        Validators.required,
        Validators.min(0),
        Validators.max(100_000),
        Validators.pattern(/^\d+$/),
      ],
    ],
    minimumOrderQuantity: [1, [Validators.required, Validators.min(1), Validators.max(10_000)]],
    sku: ['', Validators.maxLength(40)],
    weight: [0, Validators.min(0)],
    width: [0, Validators.min(0)],
    height: [0, Validators.min(0)],
    depth: [0, Validators.min(0)],
    warrantyInformation: [WARRANTIES[0]],
    shippingInformation: [DELIVERY_TIMES[2]],
    returnPolicy: [RETURN_POLICIES[2]],
    /** Separated by commas. */
    tags: ['', Validators.maxLength(300)],
  });
  private readonly values = toSignal(this.form.valueChanges, { initialValue: this.form.value });
  /** What customers will see. */
  protected readonly preview = computed(() => ({
    price: Number(this.values().price) || 0,
    discount: Math.min(95, Number(this.values().discountPercentage) || 0),
  }));

  /** The first one is the cover. */
  protected readonly images = signal<readonly string[]>([]);
  protected readonly maxImages = MAX_IMAGES;
  protected readonly uploading = signal(false);
  protected readonly saving = signal(false);
  protected readonly submitted = signal(false);

  constructor() {
    effect(() => {
      const state = this.product.state();
      if (state.status === 'ready' && state.data) {
        const product = state.data;
        untracked(() => this.fill(product));
      }
    });
  }

  protected isInvalid(name: string): boolean {
    const control = this.form.get(name);
    return !!control?.invalid && (control.touched || this.submitted());
  }

  protected async addImages(field: HTMLInputElement): Promise<void> {
    const files = [...(field.files ?? [])].slice(0, MAX_IMAGES - this.images().length);
    // Emptied, so the same file can be chosen again.
    field.value = '';
    this.uploading.set(true);
    try {
      for (const file of files) {
        const image = await shrinkImage(file);
        if (!image) {
          this.fail('errors.imageExpected');
          continue;
        }
        const url = await firstValueFrom(this.catalog.uploadImage(image));
        this.images.update((images) => [...images, url]);
      }
    } catch (error) {
      this.fail(messageKeyOf(error));
    } finally {
      this.uploading.set(false);
    }
  }

  protected removeImage(url: string): void {
    this.images.update((images) => images.filter((image) => image !== url));
  }

  protected useAsCover(url: string): void {
    this.images.update((images) => [url, ...images.filter((image) => image !== url)]);
  }

  protected save(): void {
    this.submitted.set(true);
    if (this.saving() || this.uploading()) return;
    if (this.form.invalid || this.images().length === 0) {
      const target = this.form.invalid ? '.ng-invalid[formControlName]' : '#images';
      this.host.nativeElement.querySelector<HTMLElement>(target)?.focus();
      return;
    }
    this.saving.set(true);
    const id = this.id();
    const draft = this.draft();
    const request = id ? this.catalog.update(Number(id), draft) : this.catalog.create(draft);
    request.subscribe({
      next: (saved) => {
        this.toasts.show(
          this.transloco.translate(id ? 'admin.form.changed' : 'admin.form.added', {
            title: saved.title,
          }),
        );
        void this.router.navigate(['/admin/products', saved.id], {
          queryParamsHandling: 'preserve',
          replaceUrl: true,
        });
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.fail(messageKeyOf(error));
      },
    });
  }

  private draft(): ProductDraft {
    const { width, height, depth, tags, ...rest } = this.form.getRawValue();
    return {
      ...rest,
      // An emptied number field holds null.
      weight: rest.weight ?? 0,
      dimensions: { width: width ?? 0, height: height ?? 0, depth: depth ?? 0 },
      tags: tags
        .split(/[,،]/)
        .map((tag) => tag.trim().slice(0, 30))
        .filter(Boolean)
        .slice(0, MAX_TAGS),
      images: [...this.images()],
    };
  }

  private fill(product: Product): void {
    const { dimensions, tags, images, brand, ...rest } = product;
    this.form.patchValue({ ...rest, ...dimensions, brand: brand ?? '', tags: tags.join(', ') });
    this.images.set(images);
  }

  private fail(messageKey: string): void {
    this.toasts.show(this.transloco.translate(messageKey), 'danger');
  }
}
