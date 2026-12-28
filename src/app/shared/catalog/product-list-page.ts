import { computed, Directive, inject, input } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { catchError, debounceTime, filter, map, of, Subject } from 'rxjs';
import { loadable } from '@core/http/loadable';
import { ProductQuery, ProductSort, SortDirection, SortField } from '@domain/catalog/product.model';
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

  protected readonly activeSort = computed(() => parseSort(this.sort()));

  protected readonly query = computed<ProductQuery>(() => {
    const sort = this.activeSort();
    return {
      search: this.q()?.trim() || undefined,
      category: this.category() || undefined,
      sort: sort ? `${sort.field}-${sort.direction}` : undefined,
      page: parsePage(this.page()),
      pageSize: this.pageSize(),
    };
  });
  protected readonly hasFilters = computed(() => !!this.query().search || !!this.query().category);

  protected readonly results = loadable(this.query, (query) => this.catalog.getProducts(query), {
    keepPrevious: true,
  });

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

  protected clearFilters(): void {
    this.updateFilters({ q: null, category: null });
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
