import { computed, Directive, inject, input, Signal, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { catchError, debounceTime, filter, map, Observable, of, Subject } from 'rxjs';
import { loadable } from '@core/http/loadable';
import {
  ProductFilters,
  ProductQuery,
  ProductSort,
  ProductSummary,
  SortDirection,
  SortField,
} from '@domain/catalog/product.model';
import { ProductsService } from '@domain/catalog/products.service';
import { parsePage, parsePageSize } from '@shared/ui/pagination/page-params';

const SORT_FIELDS: readonly string[] = [
  'title',
  'category',
  'price',
  'discount',
  'rating',
  'stock',
] satisfies SortField[];

/**
 * Shared behavior of the storefront and admin product lists. Search, category, sort and page live
 * in the URL, so results can be shared and the back button works.
 */
@Directive()
export abstract class ProductListPage {
  private readonly catalog = inject(ProductsService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  // Bound from query parameters.
  readonly q = input<string>();
  readonly category = input<string>();
  readonly sort = input<string>();
  readonly page = input<string>();
  readonly size = input<string>();

  /** Sizes to choose from, the default first. */
  protected abstract readonly pageSizes: readonly number[];
  protected readonly pageSize = computed(() => parsePageSize(this.size(), this.pageSizes));

  /** What a page filters by besides the search and category. Empty values are left undefined. */
  protected readonly extraFilters: Signal<ProductFilters> = signal({});
  /** Query parameters that `clearFilters` removes. */
  protected readonly filterParams: readonly string[] = ['q', 'category'];

  protected readonly activeSort = computed(() => parseSort(this.sort()));

  protected readonly query = computed<ProductQuery>(() => {
    const sort = this.activeSort();
    return {
      search: this.q()?.trim() || undefined,
      category: this.category() || undefined,
      ...this.extraFilters(),
      sort: sort ? `${sort.field}-${sort.direction}` : undefined,
      page: parsePage(this.page()),
      pageSize: this.pageSize(),
    };
  });
  protected readonly hasFilters = computed(() => {
    const { search, category } = this.query();
    return [search, category, ...Object.values(this.extraFilters())].some(
      (value) => value !== undefined,
    );
  });

  protected readonly results = loadable(
    computed(() => ({ query: this.query(), version: this.catalog.version() })),
    ({ query }) => this.catalog.getProducts(query),
    { keepPrevious: true },
  );

  /** The list still works without the category filter if this request fails. */
  protected readonly categories = toSignal(
    this.catalog.getCategories().pipe(catchError(() => of([]))),
    { initialValue: [] },
  );

  protected readonly searchTerms = new Subject<string>();

  constructor() {
    this.searchTerms
      .pipe(
        debounceTime(300),
        map((term) => term.trim()),
        // Compared with the URL rather than the last typed term: "Clear filters" and the back
        // button also change the search, and the same term must work again after them.
        filter((term) => term !== (this.query().search ?? '')),
        takeUntilDestroyed(),
      )
      .subscribe((term) => this.updateFilters({ q: term || null }, !!this.query().search));
  }

  /**
   * Any change other than paging goes back to the first page. `replaceUrl` keeps each pause while
   * typing from becoming its own step in the browser history.
   */
  protected updateFilters(changes: Params, replaceUrl = false): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: null, ...changes },
      queryParamsHandling: 'merge',
      replaceUrl,
    });
  }

  /** All the products the filters let through, not only those on this page. */
  protected matching(): Observable<ProductSummary[]> {
    // The API takes a page size of zero as no limit.
    return this.catalog
      .getProducts({ ...this.query(), page: 1, pageSize: 0 })
      .pipe(map(({ products }) => products));
  }

  protected clearFilters(): void {
    this.updateFilters(Object.fromEntries(this.filterParams.map((name) => [name, null])));
  }
}

/** Returns null for a missing or unknown sort, which leaves the API's own order. */
function parseSort(
  value: string | undefined,
): { field: SortField; direction: SortDirection } | null {
  const [field, direction] = (value ?? '').split('-');
  return SORT_FIELDS.includes(field) && (direction === 'asc' || direction === 'desc')
    ? { field: field as SortField, direction }
    : null;
}

/** Builds the `sort` query parameter. */
export function sortParam(field: SortField, direction: SortDirection): ProductSort {
  return `${field}-${direction}`;
}
