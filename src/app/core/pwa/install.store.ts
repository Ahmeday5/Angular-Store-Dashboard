import { Injectable, signal } from '@angular/core';

/** What Chrome, Edge and Android browsers send when the site can be installed. */
interface InstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
}

/** Offers to install the site as an app, in the browsers that let a page ask. */
@Injectable({ providedIn: 'root' })
export class InstallStore {
  private event: InstallPromptEvent | null = null;
  private readonly possible = signal(false);
  readonly available = this.possible.asReadonly();

  constructor() {
    window.addEventListener('beforeinstallprompt', (event) => {
      // Without this, Android shows a bar of its own over the page.
      event.preventDefault();
      this.keep(event as InstallPromptEvent);
    });
    window.addEventListener('appinstalled', () => this.keep(null));
  }

  async install(): Promise<void> {
    const event = this.event;
    // Each event can only be used once.
    this.keep(null);
    await event?.prompt();
  }

  private keep(event: InstallPromptEvent | null): void {
    this.event = event;
    this.possible.set(event !== null);
  }
}
