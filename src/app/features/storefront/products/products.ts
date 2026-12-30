import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { Params } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { NumberPipe, PluralPipe } from '@core/i18n/format.pipes';
import { CurrencyStore } from '@core/i18n/currency.store';
import { Formatter } from '@core/i18n/formatter';
import { ProductFilters, ProductSort } from '@domain/catalog/product.model';
import { ProductListPage } from '@shared/catalog/product-list-page';
import { TermPipe } from '@shared/catalog/term.pipe';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Pagination } from '@shared/ui/pagination/pagination';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { ProductGrid } from '../components/product-grid/product-grid';
import { FilterDrawer } from './filter-drawer/filter-drawer';

/** Labels are translation keys. */
const SORT_OPTIONS: readonly { value: ProductSort; label: string }[] = [
  { value: 'rating-desc', label: 'products.sorts.rating' },
  { value: 'price-asc', label: 'products.sorts.priceUp' },
  { value: 'price-desc', label: 'products.sorts.priceDown' },
  { value: 'discount-desc', label: 'products.sorts.discount' },
];

interface Chip {
  label: string;
  /** The change to the address that removes it. */
  without: Params;
}

@Component({
  selector: 'app-products',
  imports: [
    EmptyState,
    ErrorState,
    FilterDrawer,
    NumberPipe,
    PageHeader,
    Pagination,
    PluralPipe,
    ProductGrid,
    Skeleton,
    TermPipe,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './products.html',
})
export class Products extends ProductListPage {
  protected override readonly pageSizes = [12, 24, 48];
  protected readonly sortOptions = SORT_OPTIONS;

  // Bound from query parameters, like the ones of the base class.
  readonly brand = input<string>();
  readonly minPrice = input<string>();
  readonly maxPrice = input<string>();
  readonly rating = input<string>();
  readonly inStock = input<string>();
  readonly onSale = input<string>();

  private readonly format = inject(Formatter);
  private readonly currency = inject(CurrencyStore);
  private readonly transloco = inject(TranslocoService);

  protected readonly filtering = signal(false);

  protected override readonly filterParams = [
    'q',
    'category',
    'brand',
    'minPrice',
    'maxPrice',
    'rating',
    'inStock',
    'onSale',
  ];
  protected override readonly extraFilters = computed<ProductFilters>(() => ({
    brands: this.brand()?.split(',').filter(Boolean),
    minPrice: amount(this.minPrice()),
    maxPrice: amount(this.maxPrice()),
    minRating: amount(this.rating()),
    inStock: this.inStock() === 'true' || undefined,
    onSale: this.onSale() === 'true' || undefined,
  }));

  /** One per filter in use, shown above the results. */
  protected readonly chips = computed<Chip[]>(() => {
    const { brands = [], minPrice, maxPrice, minRating, inStock, onSale } = this.extraFilters();
    const chips: Chip[] = brands.map((brand) => ({
      label: brand,
      without: { brand: brands.filter((other) => other !== brand).join() || null },
    }));
    const add = (used: unknown, key: string, value: string, param: string) => {
      if (used === undefined) return;
      const label = this.transloco.translate(`products.chips.${key}`, { value });
      chips.push({ label, without: { [param]: null } });
    };
    const money = (dollars = 0) =>
      this.currency.currency() === 'USD'
        ? this.format.money(dollars)
        : this.currency.write(dollars);
    add(minPrice, 'from', money(minPrice), 'minPrice');
    add(maxPrice, 'to', money(maxPrice), 'maxPrice');
    add(minRating, 'rating', this.format.number(minRating ?? 0), 'rating');
    add(inStock, 'inStock', '', 'inStock');
    add(onSale, 'onSale', '', 'onSale');
    return chips;
  });
}

/** Anything but a number that makes sense is ignored. */
function amount(value: string | undefined): number | undefined {
  const parsed = Number(value);
  return value && parsed >= 0 && Number.isFinite(parsed) ? parsed : undefined;
}
