import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { AuthStore } from '@domain/auth/auth.store';
import { LanguageToggle } from '@shared/ui/language-toggle/language-toggle';
import { PreferencesMenu } from '@shared/ui/preferences-menu/preferences-menu';
import { ThemeToggle } from '@shared/ui/theme-toggle/theme-toggle';
import { AdminBreadcrumbs } from '../admin-breadcrumbs/admin-breadcrumbs';
import { AdminNotifications } from '../admin-notifications/admin-notifications';
import { QuickSearch } from '../quick-search/quick-search';
import { SidebarStore } from '../sidebar.store';

@Component({
  selector: 'app-admin-topbar',
  imports: [
    AdminBreadcrumbs,
    AdminNotifications,
    LanguageToggle,
    PreferencesMenu,
    QuickSearch,
    RouterLink,
    ThemeToggle,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-topbar.html',
  styleUrl: './admin-topbar.scss',
  host: { class: 'd-block sticky-top bg-body border-bottom' },
})
export class AdminTopbar {
  /** Emits the button, so focus can go back to it when the drawer closes. */
  readonly openMenu = output<HTMLElement>();

  private readonly router = inject(Router);
  protected readonly sidebar = inject(SidebarStore);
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
