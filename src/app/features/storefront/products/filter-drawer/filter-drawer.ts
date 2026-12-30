import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { Params } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { loadable } from '@core/http/loadable';
import { CurrencyStore } from '@core/i18n/currency.store';
import { NumberPipe, PluralPipe } from '@core/i18n/format.pipes';
import { ProductFilters } from '@domain/catalog/product.model';
import { ProductsService } from '@domain/catalog/products.service';
import { Drawer } from '@shared/ui/drawer/drawer';

/** Above this many brands, a field to search them appears. */
const MANY_BRANDS = 8;

/** Filters that apply at once. The page keeps them in its address, and this only emits changes. */
@Component({
  selector: 'app-filter-drawer',
  imports: [Drawer, NumberPipe, PluralPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './filter-drawer.html',
  styleUrl: './filter-drawer.scss',
})
export class FilterDrawer {
  private readonly catalog = inject(ProductsService);
  private readonly currency = inject(CurrencyStore);

  readonly filters = input.required<ProductFilters>();
  /** How many products match. Null while that is not known. */
  readonly total = input.required<number | null>();

  /** Query parameters to change. */
  readonly changed = output<Params>();
  readonly cleared = output<void>();
  readonly closed = output<void>();

  private readonly facets = loadable(
    computed(() => this.filters().category),
    (category) => this.catalog.getFacets(category),
  );
  protected readonly available = computed(() => {
    const state = this.facets.state();
    return state.status === 'ready' ? state.data : null;
  });

  protected readonly symbol = computed(() => {
    const currency = this.currency.currency();
    return currency === 'USD' ? '$' : currency;
  });
  /** In the visitor's currency. The address keeps dollars, so a shared link works for everyone. */
  protected readonly prices = computed(() => [
    {
      param: 'minPrice' as const,
      label: 'products.priceFrom',
      value: this.shown(this.filters().minPrice),
      hint: this.shown(this.available()?.minPrice),
    },
    {
      param: 'maxPrice' as const,
      label: 'products.priceTo',
      value: this.shown(this.filters().maxPrice),
      hint: this.shown(this.available()?.maxPrice),
    },
  ]);
  protected readonly ratings = [4, 3, 2];

  protected readonly brandTerm = signal('');
  protected readonly searchableBrands = computed(
    () => (this.available()?.brands.length ?? 0) > MANY_BRANDS,
  );
  protected readonly brands = computed(() => {
    const term = this.brandTerm().trim().toLowerCase();
    const chosen = this.filters().brands ?? [];
    return (this.available()?.brands ?? [])
      .filter((name) => name.toLowerCase().includes(term))
      .map((name) => ({ name, chosen: chosen.includes(name) }));
  });

  protected toggleBrand(name: string): void {
    const chosen = this.filters().brands ?? [];
    const next = chosen.includes(name)
      ? chosen.filter((other) => other !== name)
      : [...chosen, name];
    this.changed.emit({ brand: next.join() || null });
  }

  protected setPrice(param: 'minPrice' | 'maxPrice', { value }: HTMLInputElement): void {
    const dollars = this.currency.toDollars(Number(value));
    this.changed.emit({ [param]: dollars > 0 ? Number(dollars.toFixed(6)) : null });
  }

  private shown(dollars: number | undefined): number | undefined {
    return dollars === undefined
      ? undefined
      : Number(this.currency.fromDollars(dollars).toFixed(2));
  }
}
