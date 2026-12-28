import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { ConfirmService } from '@core/feedback/confirm.service';

/** Mounted once in the root component. Open it through `ConfirmService.ask()`. */
@Component({
  selector: 'app-confirm-dialog',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.scss',
})
export class ConfirmDialog {
  protected readonly confirm = inject(ConfirmService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    // After render, so the browser can move focus to the first button on open.
    afterRenderEffect(() => {
      const dialog = this.dialog().nativeElement;
      const isRequested = this.confirm.request() !== null;
      if (isRequested && !dialog.open) dialog.showModal();
      if (!isRequested && dialog.open) dialog.close();
    });
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    this.confirm.settle(false);
  }
}
