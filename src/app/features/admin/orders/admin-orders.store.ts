import { computed, inject, Injectable, signal } from '@angular/core';
import { map } from 'rxjs';
import { isOrderStatus, Order, OrderStatus } from '../../../core/models/order.model';
import { ProductsService } from '../../../core/services/products.service';
import { OrdersStore } from '../../../core/state/orders.store';
import { persistedList } from '../../../core/state/persisted-signal';
import { loadable, LoadState } from '../../../core/utils/loadable';
import { buildSampleOrders } from './sample-orders';

export interface AdminOrder extends Order {
  /** Made-up order, rather than one placed in this browser. */
  sample: boolean;
}

interface SampleChange {
  id: string;
  status: OrderStatus;
}

/** Orders placed in this browser together with the samples. */
@Injectable({ providedIn: 'root' })
export class AdminOrdersStore {
  private readonly catalog = inject(ProductsService);
  private readonly placed = inject(OrdersStore);

  private readonly samples = loadable(signal(null), () =>
    this.catalog.getAllProducts().pipe(map(buildSampleOrders)),
  );
  /** Samples are rebuilt on every visit, so only their changed statuses are saved. */
  private readonly sampleChanges = persistedList('halden.sample-orders', isSampleChange);

  /** Newest first. */
  readonly state = computed<LoadState<AdminOrder[]>>(() => {
    const samples = this.samples.state();
    if (samples.status !== 'ready') return samples;

    const changes = new Map(this.sampleChanges().map(({ id, status }) => [id, status]));
    const orders = [
      ...this.placed.orders().map((order) => ({ ...order, sample: false })),
      ...samples.data.map((order) => ({
        ...order,
        status: changes.get(order.id) ?? order.status,
        sample: true,
      })),
    ];
    return {
      status: 'ready',
      data: orders.sort((a, b) => b.placedAt.localeCompare(a.placedAt)),
    };
  });

  reload(): void {
    this.samples.reload();
  }

  setStatus({ id, sample }: AdminOrder, status: OrderStatus): void {
    if (!sample) {
      this.placed.setStatus(id, status);
      return;
    }
    this.sampleChanges.update((changes) => [
      ...changes.filter((change) => change.id !== id),
      { id, status },
    ]);
  }
}

function isSampleChange(value: unknown): value is SampleChange {
  if (typeof value !== 'object' || value === null) return false;
  const change = value as Partial<Record<keyof SampleChange, unknown>>;
  return typeof change.id === 'string' && isOrderStatus(change.status);
}
