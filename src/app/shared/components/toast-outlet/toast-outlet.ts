import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService, ToastTone } from '../../../core/services/toast.service';

const ICONS: Record<ToastTone, string> = {
  success: 'bi-check-circle-fill text-success',
  danger: 'bi-exclamation-circle-fill text-danger',
  info: 'bi-info-circle-fill text-info',
};

/** Mounted once in the root component. Show messages through `ToastService.show()`. */
@Component({
  selector: 'app-toast-outlet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toast-container position-fixed bottom-0 end-0 p-3" role="status" aria-live="polite">
      @for (toast of toasts.toasts(); track toast.id) {
        <div class="toast show border-0 shadow-lg bg-body" animate.leave="toast-leave">
          <div class="d-flex align-items-center gap-3 p-2 ps-3">
            <i class="bi fs-5 {{ icons[toast.tone] }}" aria-hidden="true"></i>
            <span class="flex-grow-1 fs-6">{{ toast.message }}</span>
            <button
              type="button"
              class="btn btn-icon text-secondary"
              aria-label="Dismiss"
              (click)="toasts.dismiss(toast.id)"
            >
              <i class="bi bi-x-lg fs-6" aria-hidden="true"></i>
            </button>
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    .toast {
      animation: toast-in 240ms var(--app-ease);
    }

    .toast-leave {
      animation: toast-out 160ms ease-in forwards;
    }

    @keyframes toast-out {
      to {
        opacity: 0;
        transform: translateX(24px);
      }
    }

    @keyframes toast-in {
      from {
        opacity: 0;
        transform: translateY(16px);
      }
    }
  `,
})
export class ToastOutlet {
  protected readonly toasts = inject(ToastService);
  protected readonly icons = ICONS;
}
