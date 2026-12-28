import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NavigationEnd, NavigationError, Router, RouterOutlet } from '@angular/router';
import { first } from 'rxjs';
import { ConfirmDialog } from '@shared/ui/confirm-dialog/confirm-dialog';
import { RouteProgress } from '@shared/ui/route-progress/route-progress';
import { ToastOutlet } from '@shared/ui/toast-outlet/toast-outlet';

@Component({
  selector: 'app-root',
  imports: [ConfirmDialog, RouteProgress, RouterOutlet, ToastOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
})
export class App {
  constructor() {
    inject(Router)
      .events.pipe(
        first((event) => event instanceof NavigationEnd || event instanceof NavigationError),
      )
      .subscribe(() => closeSplash());
  }
}

/** The opening screen is part of `index.html`, so it shows before any script has loaded. */
function closeSplash(): void {
  const splash = document.getElementById('splash');
  if (!splash) return;
  splash.classList.add('leaving');
  // A timer rather than `animationend`, which never fires in a background tab.
  setTimeout(() => splash.remove(), 700);
}
