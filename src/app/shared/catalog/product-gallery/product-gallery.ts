import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { ImageFallback } from '@shared/directives/image-fallback';

@Component({
  selector: 'app-product-gallery',
  imports: [ImageFallback, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-gallery.html',
  styleUrl: './product-gallery.scss',
})
export class ProductGallery {
  readonly images = input.required<readonly string[]>();
  readonly title = input.required<string>();

  protected readonly selected = linkedSignal({ source: this.images, computation: () => 0 });
  protected readonly current = computed(() => this.images()[this.selected()] ?? '');
  private readonly image = viewChild.required<ElementRef<HTMLImageElement>>('image');

  /** The large photo on screen, for animations that start from it. */
  photo(): HTMLImageElement {
    return this.image().nativeElement;
  }
}
