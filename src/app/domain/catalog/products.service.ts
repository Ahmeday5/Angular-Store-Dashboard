import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, shareReplay } from 'rxjs';
import { API_URL } from '@core/config/api';
import { Category } from './category.model';
import {
  Product,
  ProductListResponse,
  ProductQuery,
  ProductSort,
  ProductSummary,
  SortDirection,
  SortField,
} from './product.model';

const PRODUCTS_URL = `${API_URL}/products`;
const SUMMARY_FIELDS = 'title,category,price,discountPercentage,rating,stock,thumbnail,brand';

const SORT_KEYS: Record<SortField, string> = {
  title: 'title',
  category: 'category',
  price: 'price',
  discount: 'discountPercentage',
  rating: 'rating',
  stock: 'stock',
};

@Injectable({ providedIn: 'root' })
export class ProductsService {
  private readonly http = inject(HttpClient);

  // Shared requests: cached after the first success, and a failed one can be retried.
  private readonly categories$ = this.http
    .get<Category[]>(`${PRODUCTS_URL}/categories`)
    .pipe(shareReplay(1));

  private readonly allProducts$: Observable<ProductSummary[]> = this.http
    .get<ProductListResponse>(PRODUCTS_URL, { params: { limit: 0, select: SUMMARY_FIELDS } })
    .pipe(
      map((page) => page.products),
      shareReplay(1),
    );

  private readonly productsById = new Map<number, Observable<Product>>();

  getCategories(): Observable<Category[]> {
    return this.categories$;
  }

  /** Every product in summary form (about 40 kB), for pages that compare across the catalogue. */
  getAllProducts(): Observable<ProductSummary[]> {
    return this.allProducts$;
  }

  getProduct(id: number): Observable<Product> {
    let product$ = this.productsById.get(id);
    if (!product$) {
      product$ = this.http.get<Product>(`${PRODUCTS_URL}/${id}`).pipe(shareReplay(1));
      this.productsById.set(id, product$);
    }
    return product$;
  }

  getProducts(query: ProductQuery): Observable<ProductListResponse> {
    // DummyJSON cannot search inside a category, so that one combination is filtered here.
    return query.search && query.category
      ? this.searchWithinCategory(query, query.category)
      : this.fetchPage(query, (query.page - 1) * query.pageSize, query.pageSize);
  }

  private searchWithinCategory(
    query: ProductQuery,
    category: string,
  ): Observable<ProductListResponse> {
    return this.fetchPage({ ...query, category: undefined }, 0, 0).pipe(
      map(({ products }) => {
        const matches = products.filter((product) => product.category === category);
        const skip = (query.page - 1) * query.pageSize;
        return {
          products: matches.slice(skip, skip + query.pageSize),
          total: matches.length,
          skip,
          limit: query.pageSize,
        };
      }),
    );
  }

  /** A `limit` of 0 returns every match. */
  private fetchPage(
    query: ProductQuery,
    skip: number,
    limit: number,
  ): Observable<ProductListResponse> {
    // `/products` ignores `q`, so a search has to go through `/products/search`.
    let url = PRODUCTS_URL;
    if (query.search) url = `${PRODUCTS_URL}/search`;
    else if (query.category) url = `${PRODUCTS_URL}/category/${encodeURIComponent(query.category)}`;

    return this.http.get<ProductListResponse>(url, {
      params: {
        skip,
        limit,
        select: SUMMARY_FIELDS,
        ...(query.search && { q: query.search }),
        ...(query.sort && sortParams(query.sort)),
      },
    });
  }
}

function sortParams(sort: ProductSort): { sortBy: string; order: SortDirection } {
  const [field, order] = sort.split('-') as [SortField, SortDirection];
  return { sortBy: SORT_KEYS[field], order };
}
