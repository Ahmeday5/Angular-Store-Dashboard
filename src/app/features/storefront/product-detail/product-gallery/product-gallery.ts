import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { ImageFallback } from '../../../../shared/directives/image-fallback';

@Component({
  selector: 'app-product-gallery',
  imports: [ImageFallback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="product-media ratio ratio-1x1 rounded-4 overflow-hidden">
      <!-- A new element per image replays the fade and resets the fallback. -->
      @for (image of [current()]; track image) {
        <img class="main-image" appImageFallback [src]="image" [alt]="title()" />
      }
    </div>
    @if (images().length > 1) {
      <div class="d-flex flex-wrap gap-2 mt-3">
        @for (image of images(); track image) {
          <button
            type="button"
            class="thumb btn p-0 overflow-hidden"
            [class.selected]="$index === selected()"
            [attr.aria-label]="'Show image ' + ($index + 1) + ' of ' + images().length"
            [attr.aria-pressed]="$index === selected()"
            (click)="selected.set($index)"
          >
            <span class="product-media ratio ratio-1x1 d-block">
              <img appImageFallback [src]="image" alt="" />
            </span>
          </button>
        }
      </div>
    }
  `,
  styles: `
    .main-image {
      animation: image-in 260ms var(--app-ease);
    }

    .thumb {
      width: 4.75rem;
      border: 2px solid transparent;

      &.selected {
        border-color: var(--bs-primary);
      }
    }

    @keyframes image-in {
      from {
        opacity: 0;
      }
    }
  `,
})
export class ProductGallery {
  readonly images = input.required<readonly string[]>();
  readonly title = input.required<string>();

  protected readonly selected = linkedSignal({ source: this.images, computation: () => 0 });
  protected readonly current = computed(() => this.images()[this.selected()] ?? '');
}
