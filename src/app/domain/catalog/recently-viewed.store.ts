import { Injectable } from '@angular/core';
import { persistedList } from '@core/storage/persisted-signal';

const MAX = 9;

/** Products opened lately, newest first. Only the ids are kept, in this browser. */
@Injectable({ providedIn: 'root' })
export class RecentlyViewedStore {
  private readonly items = persistedList('halden.recent', isId);
  readonly ids = this.items.asReadonly();

  record(id: number): void {
    this.items.update((ids) => [id, ...ids.filter((other) => other !== id)].slice(0, MAX));
  }

  clear(): void {
    this.items.set([]);
  }
}

export function isId(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) > 0;
}
