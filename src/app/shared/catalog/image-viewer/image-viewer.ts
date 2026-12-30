import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { NumberPipe } from '@core/i18n/format.pipes';
import { ImageFallback } from '@shared/directives/image-fallback';

/**
 * Photos over the whole screen, as soon as it is rendered. Swiping is the browser's own
 * scrolling, and a click zooms in. Remove it when `closed` fires.
 */
@Component({
  selector: 'app-image-viewer',
  imports: [ImageFallback, NumberPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './image-viewer.html',
  styleUrl: './image-viewer.scss',
})
export class ImageViewer {
  readonly images = input.required<readonly string[]>();
  readonly title = input.required<string>();
  readonly start = input(0);
  /** Emits the photo that was on screen. */
  readonly closed = output<number>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');

  protected readonly current = linkedSignal(() => this.start());
  protected readonly zoomed = signal(false);
  protected readonly origin = signal('center');

  constructor() {
    afterNextRender(() => {
      this.dialog().nativeElement.showModal();
      this.show(this.start(), 'instant');
    });
  }

  protected onScroll(): void {
    const { scrollLeft, clientWidth } = this.track().nativeElement;
    // Scrolling counts down from zero in right-to-left pages.
    const index = Math.round(Math.abs(scrollLeft) / clientWidth);
    if (index === this.current()) return;
    this.current.set(index);
    this.zoomed.set(false);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const rtl = document.documentElement.dir === 'rtl';
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    if (event.key !== forward && event.key !== back) return;
    event.preventDefault();
    this.show(this.current() + (event.key === forward ? 1 : -1));
  }

  protected show(index: number, behavior: ScrollBehavior = 'smooth'): void {
    const track = this.track().nativeElement;
    const slide = track.children.item(index);
    slide?.scrollIntoView({ behavior, block: 'nearest', inline: 'center' });
  }

  protected toggleZoom(event: MouseEvent): void {
    this.follow(event);
    this.zoomed.update((zoomed) => !zoomed);
  }

  /** The zoomed photo moves with the pointer. */
  protected follow({ currentTarget, clientX, clientY }: MouseEvent): void {
    const box = (currentTarget as HTMLElement).getBoundingClientRect();
    const x = ((clientX - box.left) / box.width) * 100;
    const y = ((clientY - box.top) / box.height) * 100;
    this.origin.set(`${x}% ${y}%`);
  }
}
