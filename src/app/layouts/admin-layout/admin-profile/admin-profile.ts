import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { AuthStore } from '@domain/auth/auth.store';

/** Who is signed in, with a menu to sign out. Its text hides itself in the narrow sidebar. */
@Component({
  selector: 'app-admin-profile',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-profile.html',
  styleUrl: './admin-profile.scss',
  host: { class: 'd-block' },
})
export class AdminProfile {
  private readonly router = inject(Router);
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
