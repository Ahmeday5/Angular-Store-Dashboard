import { DestroyRef, Directive, ElementRef, inject, Injectable } from '@angular/core';
import { prefersReducedMotion } from '@core/motion/reduced-motion';

/** Sends a copy of a product photo from where it was added to the cart icon. */
@Injectable({ providedIn: 'root' })
export class CartFlight {
  private target: HTMLElement | null = null;

  land(target: HTMLElement | null): void {
    this.target = target;
  }

  /** Resolves when the copy lands. */
  async launch(image: HTMLImageElement): Promise<void> {
    if (!this.target || prefersReducedMotion()) return;
    const from = image.getBoundingClientRect();
    const to = this.target.getBoundingClientRect();
    const copy = image.cloneNode() as HTMLImageElement;
    copy.className = 'cart-flight';
    copy.alt = '';
    copy.removeAttribute('style');
    copy.style.inset = `${from.top}px auto auto ${from.left}px`;
    copy.style.width = `${from.width}px`;
    copy.style.height = `${from.height}px`;
    document.body.append(copy);

    const x = to.left + to.width / 2 - (from.left + from.width / 2);
    const y = to.top + to.height / 2 - (from.top + from.height / 2);
    const flight = copy.animate(
      [
        { transform: 'none', opacity: 1 },
        {
          transform: `translate(${x * 0.45}px, ${y * 0.55 - 90}px) scale(0.5) rotate(-8deg)`,
          opacity: 1,
          offset: 0.55,
        },
        { transform: `translate(${x}px, ${y}px) scale(0.06) rotate(12deg)`, opacity: 0.4 },
      ],
      { duration: 750, easing: 'cubic-bezier(0.45, 0.05, 0.3, 1)' },
    );
    // Rejects when the animation is cancelled, which is as good as landing.
    await flight.finished.catch(() => undefined);
    copy.remove();
    this.bump();
  }

  private bump(): void {
    this.target?.animate(
      [
        { transform: 'none' },
        { transform: 'scale(1.25) rotate(-9deg)' },
        { transform: 'scale(0.94) rotate(6deg)' },
        { transform: 'none' },
      ],
      { duration: 420, easing: 'ease-out' },
    );
  }
}

/** Marks the cart icon as the place where products land. */
@Directive({ selector: '[appCartTarget]' })
export class CartTarget {
  constructor() {
    const flight = inject(CartFlight);
    flight.land(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement);
    inject(DestroyRef).onDestroy(() => flight.land(null));
  }
}
