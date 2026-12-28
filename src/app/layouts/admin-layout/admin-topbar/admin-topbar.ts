import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AdminPreferences } from '../../../core/state/admin-preferences.store';
import { AuthStore } from '../../../core/state/auth.store';
import { AdminBreadcrumbs } from '../admin-breadcrumbs/admin-breadcrumbs';
import { AdminNotifications } from '../admin-notifications/admin-notifications';

@Component({
  selector: 'app-admin-topbar',
  imports: [AdminBreadcrumbs, AdminNotifications, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-topbar.html',
  styles: `
    :host {
      height: var(--app-header-height);
      z-index: 1020;
    }

    .avatar {
      display: inline-grid;
      place-items: center;
      width: 2.25rem;
      height: 2.25rem;
    }
  `,
  host: { class: 'd-block sticky-top bg-body border-bottom' },
})
export class AdminTopbar {
  /** Emits the button, so focus can go back to it when the drawer closes. */
  readonly openMenu = output<HTMLElement>();

  private readonly router = inject(Router);
  protected readonly preferences = inject(AdminPreferences);
  protected readonly auth = inject(AuthStore);

  protected readonly initials = computed(() =>
    this.auth
      .userName()
      .split(' ')
      .map((name) => name.charAt(0))
      .join(''),
  );

  protected signOut(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }
}
