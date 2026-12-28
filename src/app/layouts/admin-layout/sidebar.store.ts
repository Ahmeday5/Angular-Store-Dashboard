import { Injectable, signal } from '@angular/core';
import { readItem, writeItem } from '@core/storage/browser-storage';

const COLLAPSED_KEY = 'halden.sidebar';
const COLLAPSED = 'collapsed';
const WIDTH_KEY = 'halden.sidebar-width';

/** Width of the open sidebar in pixels. Dragging it under `collapseBelow` leaves only the icons. */
export const SIDEBAR_WIDTH = { min: 216, default: 264, max: 380, collapseBelow: 150 } as const;

/** Size of the sidebar on large screens, remembered in this browser. */
@Injectable({ providedIn: 'root' })
export class SidebarStore {
  private readonly collapsedState = signal(readItem(COLLAPSED_KEY) === COLLAPSED);
  private readonly widthState = signal(clampWidth(Number(readItem(WIDTH_KEY) ?? NaN)));

  private savedWidth = this.widthState();

  readonly collapsed = this.collapsedState.asReadonly();
  /** Kept while collapsed, so expanding goes back to the same width. */
  readonly width = this.widthState.asReadonly();

  toggle(): void {
    this.collapsedState.update((collapsed) => !collapsed);
    this.save();
  }

  /** Does not save, since it runs on every move of a drag. */
  resizeTo(width: number): void {
    const collapsed = width < SIDEBAR_WIDTH.collapseBelow;
    this.collapsedState.set(collapsed);
    if (!collapsed) this.widthState.set(clampWidth(width));
  }

  save(): void {
    // A drag that ends collapsed passed through the narrowest width, which nobody chose.
    if (this.collapsed()) this.widthState.set(this.savedWidth);
    this.savedWidth = this.width();
    writeItem(COLLAPSED_KEY, this.collapsed() ? COLLAPSED : null);
    writeItem(WIDTH_KEY, String(this.width()));
  }
}

function clampWidth(width: number): number {
  if (!Number.isFinite(width)) return SIDEBAR_WIDTH.default;
  return Math.round(Math.min(SIDEBAR_WIDTH.max, Math.max(SIDEBAR_WIDTH.min, width)));
}
