import { Directive, ElementRef, inject } from '@angular/core';

const FALLBACK_SRC = 'image-fallback.svg';

/** Swaps in a neutral placeholder when an image fails to load. */
@Directive({
  selector: 'img[appImageFallback]',
  host: { '(error)': 'useFallback()' },
})
export class ImageFallback {
  private readonly image = inject<ElementRef<HTMLImageElement>>(ElementRef).nativeElement;

  protected useFallback(): void {
    if (!this.image.src.endsWith(FALLBACK_SRC)) this.image.src = FALLBACK_SRC;
  }
}
