import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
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

  protected readonly sidebar = inject(SidebarStore);
}
