import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CustomerPage, CustomerSummary } from '@contract/api';
import { API_URL } from '@core/config/api';
import { allPages } from '@core/http/all-pages';

export type { CustomerSummary };

export const CUSTOMER_SORTS = ['recent', 'spent', 'orders', 'name'] as const;
export type CustomerSort = (typeof CUSTOMER_SORTS)[number];

export interface CustomerFilters {
  search?: string;
  sort: CustomerSort;
}

export interface CustomerQuery extends CustomerFilters {
  page: number;
  pageSize: number;
}

/** Everyone who has ordered, worked out from the orders. */
@Injectable({ providedIn: 'root' })
export class CustomersService {
  private readonly http = inject(HttpClient);

  list({ search, sort, page, pageSize }: CustomerQuery): Observable<CustomerPage> {
    return this.http.get<CustomerPage>(`${API_URL}/admin/customers`, {
      params: { sort, skip: (page - 1) * pageSize, limit: pageSize, ...(search && { q: search }) },
    });
  }

  listAll(filters: CustomerFilters): Observable<CustomerSummary[]> {
    return allPages(
      (page, pageSize) => this.list({ ...filters, page, pageSize }),
      ({ customers }) => customers,
    );
  }
}
