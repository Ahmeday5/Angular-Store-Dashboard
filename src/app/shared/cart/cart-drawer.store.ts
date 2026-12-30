import { Injectable, signal } from '@angular/core';

/** Whether the side cart is open. It is shown by the storefront layout. */
@Injectable({ providedIn: 'root' })
export class CartDrawerStore {
  private readonly visible = signal(false);
  readonly isOpen = this.visible.asReadonly();

  open(): void {
    this.visible.set(true);
  }

  close(): void {
    this.visible.set(false);
  }
}
