import { DestroyRef, Directive, ElementRef, inject, input, numberAttribute } from '@angular/core';
import { whenVisible } from './when-visible';

/**
 * Fades and lifts an element in when it scrolls into view. The value is its place in a group:
 * later items start slightly later. The styles are in `styles/_motion.scss`.
 */
@Directive({
  selector: '[appReveal]',
  host: { class: 'reveal', '[style.--reveal-order]': 'appReveal()' },
})
export class Reveal {
  readonly appReveal = input(0, { transform: (value: unknown) => numberAttribute(value, 0) });

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const stop = whenVisible(element, () => element.classList.add('revealed'));
    inject(DestroyRef).onDestroy(stop);
  }
}
