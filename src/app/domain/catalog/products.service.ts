import { HttpClient } from '@angular/common/http';
import { inject, Injectable, untracked } from '@angular/core';
import { map, Observable, of, shareReplay, tap } from 'rxjs';
import { API_URL } from '@core/config/api';
import { DataChanges } from '@core/sync/data-changes';
import {
  Category,
  Product,
  ProductDraft,
  ProductFacets,
  ProductList,
  ProductQuery,
  ProductSummary,
  ReviewDraft,
} from './product.model';

const PRODUCTS_URL = `${API_URL}/products`;
const ADMIN_URL = `${API_URL}/admin/products`;

@Injectable({ providedIn: 'root' })
export class ProductsService {
  private readonly http = inject(HttpClient);
  private readonly changes = inject(DataChanges);

  /** Goes up when a product, its stock or its rating changes. */
  readonly version = this.changes.version('catalog');

  /** Shared requests: kept after the first success, and a failed one can be retried. */
  private readonly cache = new Map<string, Observable<unknown>>();
  private cachedVersion = 0;

  getCategories(): Observable<Category[]> {
    return this.cached('categories', () => this.http.get<Category[]>(`${API_URL}/categories`));
  }

  /** Every product in summary form (about 45 kB), for pages that compare across the catalogue. */
  getAllProducts(): Observable<ProductSummary[]> {
    return this.cached('all', () =>
      this.http
        .get<ProductList>(PRODUCTS_URL, { params: { limit: 0 } })
        .pipe(map(({ products }) => products)),
    );
  }

  getProduct(id: number): Observable<Product> {
    return this.cached(`product ${id}`, () => this.http.get<Product>(`${PRODUCTS_URL}/${id}`));
  }

  getFacets(category = ''): Observable<ProductFacets> {
    return this.cached(`facets ${category}`, () =>
      this.http.get<ProductFacets>(`${PRODUCTS_URL}/facets`, {
        params: { ...(category && { category }) },
      }),
    );
  }

  /** In the order of `ids`. Products that no longer exist are left out. */
  getByIds(ids: readonly number[]): Observable<ProductSummary[]> {
    if (ids.length === 0) return of([]);
    return this.http
      .get<ProductList>(PRODUCTS_URL, { params: { ids: ids.join(), limit: 0 } })
      .pipe(map(({ products }) => products.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))));
  }

  getProducts(query: ProductQuery): Observable<ProductList> {
    const { search, category, brands, minPrice, maxPrice, minRating, inStock, onSale, sort } =
      query;
    return this.http.get<ProductList>(PRODUCTS_URL, {
      params: {
        skip: (query.page - 1) * query.pageSize,
        limit: query.pageSize,
        ...(search && { q: search }),
        ...(category && { category }),
        ...(brands?.length && { brand: brands.join() }),
        ...(minPrice !== undefined && { minPrice }),
        ...(maxPrice !== undefined && { maxPrice }),
        ...(minRating !== undefined && { minRating }),
        ...(inStock && { inStock }),
        ...(onSale && { onSale }),
        ...(sort && { sort }),
      },
    });
  }

  /** Returns the product with its new review and rating. */
  review(id: number, review: ReviewDraft): Observable<Product> {
    return this.http
      .post<Product>(`${PRODUCTS_URL}/${id}/reviews`, review)
      .pipe(tap(() => this.changed()));
  }

  create(draft: ProductDraft): Observable<Product> {
    return this.http.post<Product>(ADMIN_URL, draft).pipe(tap(() => this.changed()));
  }

  update(id: number, draft: ProductDraft): Observable<Product> {
    return this.http.put<Product>(`${ADMIN_URL}/${id}`, draft).pipe(tap(() => this.changed()));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${ADMIN_URL}/${id}`).pipe(tap(() => this.changed()));
  }

  /** Returns the address to use in a product. */
  uploadImage(image: Blob): Observable<string> {
    return this.http
      .post<{ url: string }>(`${ADMIN_URL}/images`, image)
      .pipe(map(({ url }) => url));
  }

  private changed(): void {
    this.changes.announce('catalog');
  }

  private cached<T>(key: string, load: () => Observable<T>): Observable<T> {
    const version = untracked(this.version);
    if (version !== this.cachedVersion) {
      this.cache.clear();
      this.cachedVersion = version;
    }
    let request$ = this.cache.get(key) as Observable<T> | undefined;
    if (!request$) this.cache.set(key, (request$ = load().pipe(shareReplay(1))));
    return request$;
  }
}
