import { DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import { prefersReducedMotion } from '@core/motion/reduced-motion';

/**
 * Exposes the pointer position over an element as `--pointer-x` and `--pointer-y`, from -1 to 1,
 * so its styles can move layers by different amounts.
 */
@Directive({ selector: '[appPointerDepth]' })
export class PointerDepth {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private frame = 0;

  constructor() {
    // Added directly rather than through `host`, so moving the pointer does not re-render the view.
    const listeners = new AbortController();
    const options = { signal: listeners.signal, passive: true };
    this.element.addEventListener('pointermove', (event) => this.follow(event), options);
    this.element.addEventListener('pointerleave', () => this.move(0, 0), options);
    inject(DestroyRef).onDestroy(() => {
      listeners.abort();
      cancelAnimationFrame(this.frame);
    });
  }

  private follow({ clientX, clientY, pointerType }: PointerEvent): void {
    if (pointerType !== 'mouse' || prefersReducedMotion()) return;
    const { left, top, width, height } = this.element.getBoundingClientRect();
    this.move(((clientX - left) / width) * 2 - 1, ((clientY - top) / height) * 2 - 1);
  }

  private move(x: number, y: number): void {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => {
      this.element.style.setProperty('--pointer-x', x.toFixed(3));
      this.element.style.setProperty('--pointer-y', y.toFixed(3));
    });
  }
}
