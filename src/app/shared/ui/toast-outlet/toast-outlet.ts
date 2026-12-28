import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { TOAST_VISIBLE_MS, ToastService, ToastTone } from '@core/feedback/toast.service';

const ICONS: Record<ToastTone, string> = {
  success: 'bi-check-circle-fill text-success',
  danger: 'bi-exclamation-circle-fill text-danger',
  info: 'bi-info-circle-fill text-info',
};

/** Mounted once in the root component. Show messages through `ToastService.show()`. */
@Component({
  selector: 'app-toast-outlet',
  imports: [RouterLink, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './toast-outlet.html',
  styleUrl: './toast-outlet.scss',
})
export class ToastOutlet {
  protected readonly toasts = inject(ToastService);
  protected readonly icons = ICONS;
  protected readonly visibleMs = TOAST_VISIBLE_MS;
}
