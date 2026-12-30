import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, tap } from 'rxjs';
import { SalesReport as SalesAnswer } from '@contract/api';
import { API_URL } from '@core/config/api';
import { allPages } from '@core/http/all-pages';
import { DataChanges } from '@core/sync/data-changes';
import { AdminOrder, AdminOrderPage, AdminSummary, OrderStatus } from './order.model';
import { DateRange, SalesReport, toSalesReport } from './sales-report';

const ADMIN_URL = `${API_URL}/admin`;

export interface AdminOrderFilters {
  search?: string;
  status?: OrderStatus | null;
  /** The email address of one customer. */
  customer?: string;
}

export interface AdminOrderQuery extends AdminOrderFilters {
  page: number;
  pageSize: number;
}

/** Orders placed by the visitor together with the samples, for the admin area. */
@Injectable({ providedIn: 'root' })
export class AdminOrdersService {
  private readonly http = inject(HttpClient);
  private readonly changes = inject(DataChanges);

  readonly version = this.changes.version('orders');

  /** Newest first. */
  list({ search, status, customer, page, pageSize }: AdminOrderQuery): Observable<AdminOrderPage> {
    return this.http.get<AdminOrderPage>(`${ADMIN_URL}/orders`, {
      params: {
        skip: (page - 1) * pageSize,
        limit: pageSize,
        ...(search && { q: search }),
        ...(status && { status }),
        ...(customer && { customer }),
      },
    });
  }

  listAll(filters: AdminOrderFilters): Observable<AdminOrder[]> {
    return allPages(
      (page, pageSize) => this.list({ ...filters, page, pageSize }),
      ({ orders }) => orders,
    );
  }

  get(id: string): Observable<AdminOrder> {
    return this.http.get<AdminOrder>(`${ADMIN_URL}/orders/${encodeURIComponent(id)}`);
  }

  summary(): Observable<AdminSummary> {
    return this.http.get<AdminSummary>(`${ADMIN_URL}/summary`);
  }

  report({ from, to }: DateRange): Observable<SalesReport> {
    const offset = new Date().getTimezoneOffset();
    return this.http
      .get<SalesAnswer>(`${ADMIN_URL}/reports/sales`, { params: { from, to, offset } })
      .pipe(map(toSalesReport));
  }

  /** Returns the ids that moved. The others were not at the step before this one. */
  setStatus(ids: readonly string[], status: OrderStatus): Observable<string[]> {
    return this.http
      .post<{ updated: string[] }>(`${ADMIN_URL}/orders/status`, { ids, status })
      .pipe(
        map(({ updated }) => updated),
        tap(() => {
          this.changes.announce('orders');
          if (status === 'cancelled') this.changes.announce('catalog');
        }),
      );
  }
}
