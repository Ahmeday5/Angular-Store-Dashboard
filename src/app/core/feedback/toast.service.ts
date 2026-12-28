import { Injectable, signal } from '@angular/core';

export type ToastTone = 'success' | 'danger' | 'info';

export interface ToastAction {
  label: string;
  /** Router path. */
  path: string;
}

export interface Toast {
  id: number;
  message: string;
  tone: ToastTone;
  action?: ToastAction;
}

/** Also the length of the toast's countdown bar. */
export const TOAST_VISIBLE_MS = 4500;
const MAX_VISIBLE = 3;

/** Messages arrive already translated. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly items = signal<readonly Toast[]>([]);
  private nextId = 0;

  readonly toasts = this.items.asReadonly();

  /** In a background tab the toast waits until the visitor comes back, or they would miss it. */
  show(message: string, tone: ToastTone = 'success', action?: ToastAction): void {
    if (document.hidden) {
      document.addEventListener('visibilitychange', () => this.show(message, tone, action), {
        once: true,
      });
      return;
    }
    const toast: Toast = { id: this.nextId++, message, tone, action };
    this.items.update((items) => [...items, toast].slice(-MAX_VISIBLE));
    setTimeout(() => this.dismiss(toast.id), TOAST_VISIBLE_MS);
  }

  dismiss(id: number): void {
    this.items.update((items) => items.filter((item) => item.id !== id));
  }
}
