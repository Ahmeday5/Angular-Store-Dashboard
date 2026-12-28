import { ApplicationRef, inject, Injectable } from '@angular/core';
import { prefersReducedMotion } from './reduced-motion';

/** Animates a change to the whole page, such as a new theme or language. */
@Injectable({ providedIn: 'root' })
export class ViewTransitions {
  private readonly app = inject(ApplicationRef);

  /** With `origin`, the new page grows out of that element as a circle. */
  run(update: () => void, origin?: Element): void {
    // Older browsers do not have view transitions: there the change is instant.
    if (!('startViewTransition' in document) || prefersReducedMotion()) {
      update();
      return;
    }
    const root = document.documentElement;
    if (origin) root.dataset['revealingTheme'] = '';
    const transition = document.startViewTransition(() => {
      update();
      this.app.tick();
    });
    if (origin) {
      transition.ready.then(() => this.revealFrom(origin)).catch(() => undefined);
    }
    transition.finished
      // A transition is skipped when another one starts first, which is not an error here.
      .catch(() => undefined)
      .finally(() => delete root.dataset['revealingTheme']);
  }

  private revealFrom(origin: Element): void {
    const { left, top, width, height } = origin.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.documentElement.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      {
        duration: 600,
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        pseudoElement: '::view-transition-new(root)',
      },
    );
  }
}
