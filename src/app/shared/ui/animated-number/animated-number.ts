import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { Formatter } from '@core/i18n/formatter';
import { tween } from '@core/motion/tween';
import { whenVisible } from '../../motion/when-visible';

const DURATION = 1100;

/** Counts up to its value when it scrolls into view, and from the old value to a new one. */
@Component({
  selector: 'app-animated-number',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './animated-number.html',
  host: { class: 'tabular' },
})
export class AnimatedNumber {
  private readonly format = inject(Formatter);

  readonly value = input.required<number>();
  readonly kind = input<'number' | 'decimal' | 'money'>('number');

  private readonly visible = signal(false);
  private readonly shown = signal(0);

  protected readonly text = computed(() => this.render(this.shown()));
  protected readonly finalText = computed(() => this.render(this.value()));

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    inject(DestroyRef).onDestroy(whenVisible(element, () => this.visible.set(true)));

    effect((onCleanup) => {
      const to = this.value();
      if (!this.visible()) return;
      const from = untracked(this.shown);
      onCleanup(tween(DURATION, (progress) => this.shown.set(from + (to - from) * progress)));
    });
  }

  private render(value: number): string {
    if (this.kind() === 'money') return this.format.money(value);
    return this.format.number(value, this.kind() === 'decimal' ? 2 : 0);
  }
}
