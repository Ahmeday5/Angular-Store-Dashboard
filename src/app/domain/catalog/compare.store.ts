import { Injectable } from '@angular/core';
import { persistedList } from '@core/storage/persisted-signal';
import { isId } from './recently-viewed.store';

export const MAX_COMPARED = 4;

/** Products picked to be compared side by side. Only the ids are kept, in this browser. */
@Injectable({ providedIn: 'root' })
export class CompareStore {
  private readonly items = persistedList('halden.compare', isId);
  readonly ids = this.items.asReadonly();

  has(id: number): boolean {
    return this.items().includes(id);
  }

  /** Returns false when the list is full. */
  add(id: number): boolean {
    if (this.has(id)) return true;
    if (this.items().length >= MAX_COMPARED) return false;
    this.items.update((ids) => [...ids, id]);
    return true;
  }

  remove(id: number): void {
    this.items.update((ids) => ids.filter((other) => other !== id));
  }

  clear(): void {
    this.items.set([]);
  }
}
