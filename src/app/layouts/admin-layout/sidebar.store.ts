import { Injectable, signal } from '@angular/core';
import { readItem, writeItem } from '@core/storage/browser-storage';

const STORAGE_KEY = 'halden.sidebar';
const COLLAPSED = 'collapsed';

/** Whether the sidebar is collapsed on large screens, remembered in this browser. */
@Injectable({ providedIn: 'root' })
export class SidebarStore {
  private readonly state = signal(readItem(STORAGE_KEY) === COLLAPSED);

  readonly collapsed = this.state.asReadonly();

  toggle(): void {
    this.state.update((collapsed) => !collapsed);
    writeItem(STORAGE_KEY, this.state() ? COLLAPSED : null);
  }
}
