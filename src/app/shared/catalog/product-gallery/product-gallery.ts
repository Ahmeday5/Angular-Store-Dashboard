import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { ImageFallback } from '@shared/directives/image-fallback';

@Component({
  selector: 'app-product-gallery',
  imports: [ImageFallback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-gallery.html',
  styleUrl: './product-gallery.scss',
})
export class ProductGallery {
  readonly images = input.required<readonly string[]>();
  readonly title = input.required<string>();

  protected readonly selected = linkedSignal({ source: this.images, computation: () => 0 });
  protected readonly current = computed(() => this.images()[this.selected()] ?? '');
}
