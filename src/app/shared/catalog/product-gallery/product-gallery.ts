import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { ImageFallback } from '@shared/directives/image-fallback';
import { ImageViewer } from '../image-viewer/image-viewer';

@Component({
  selector: 'app-product-gallery',
  imports: [ImageFallback, ImageViewer, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-gallery.html',
  styleUrl: './product-gallery.scss',
})
export class ProductGallery {
  readonly images = input.required<readonly string[]>();
  readonly title = input.required<string>();
  /** The photo of the card that was opened grows into this one. Only one gallery may do so. */
  readonly morph = input(true);

  protected readonly selected = linkedSignal({ source: this.images, computation: () => 0 });
  protected readonly current = computed(() => this.images()[this.selected()] ?? '');
  protected readonly viewing = signal(false);
  /** The point under the mouse stays in place while the photo is enlarged. */
  protected readonly origin = signal('center');
  private readonly image = viewChild.required<ElementRef<HTMLImageElement>>('image');

  protected follow({ currentTarget, clientX, clientY }: PointerEvent): void {
    const box = (currentTarget as HTMLElement).getBoundingClientRect();
    const x = ((clientX - box.left) / box.width) * 100;
    const y = ((clientY - box.top) / box.height) * 100;
    this.origin.set(`${x}% ${y}%`);
  }

  /** The large photo on screen, for animations that start from it. */
  photo(): HTMLImageElement {
    return this.image().nativeElement;
  }
}
