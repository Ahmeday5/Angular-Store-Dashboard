import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

/**
 * Panel that slides in from the side as soon as it is rendered. Remove it when `closed` fires.
 * Content marked `drawerFooter` stays at the bottom while the rest scrolls.
 */
@Component({
  selector: 'app-drawer',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './drawer.html',
  styleUrl: './drawer.scss',
  host: { '(click)': 'closeOnBackdrop($event)' },
})
export class Drawer {
  readonly heading = input.required<string>();
  readonly closed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());

    const router = inject(Router);
    router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      // Filters only change the query, and leave the drawer open.
      if (event instanceof NavigationStart && path(event.url) !== path(router.url)) this.close();
    });
  }

  close(): void {
    this.dialog().nativeElement.close();
  }

  /** The panel fills the dialog, so a click on the dialog itself is a click on the backdrop. */
  protected closeOnBackdrop(event: Event): void {
    if (event.target === this.dialog().nativeElement) this.close();
  }
}

function path(url: string): string {
  return url.split('?')[0];
}
