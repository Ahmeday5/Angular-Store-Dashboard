import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map, startWith } from 'rxjs';

interface Breadcrumb {
  label: string;
  url: string;
}

/** Built from the `breadcrumb` value in route data. */
@Component({
  selector: 'app-admin-breadcrumbs',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav aria-label="Breadcrumb">
      <ol class="breadcrumb flex-nowrap text-nowrap mb-0">
        @for (crumb of breadcrumbs(); track crumb.url) {
          @if ($last) {
            <li class="breadcrumb-item active text-truncate" aria-current="page">
              {{ crumb.label }}
            </li>
          } @else {
            <li class="breadcrumb-item">
              <a [routerLink]="crumb.url">{{ crumb.label }}</a>
            </li>
          }
        }
      </ol>
    </nav>
  `,
})
export class AdminBreadcrumbs {
  private readonly router = inject(Router);

  protected readonly breadcrumbs = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      startWith(null),
      map(() => this.build()),
    ),
    { requireSync: true },
  );

  private build(): Breadcrumb[] {
    const breadcrumbs: Breadcrumb[] = [];
    let url = '';
    let route: ActivatedRouteSnapshot | null = this.router.routerState.snapshot.root;
    while (route) {
      url += route.url.map((segment) => `/${segment.path}`).join('');
      // Read from the config: `route.data` also holds values inherited from parents.
      const label = route.routeConfig?.data?.['breadcrumb'] as string | undefined;
      if (label) breadcrumbs.push({ label, url });
      route = route.firstChild;
    }
    return breadcrumbs;
  }
}
