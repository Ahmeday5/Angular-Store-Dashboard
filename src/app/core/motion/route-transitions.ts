import { inject } from '@angular/core';
import { Router, ViewTransitionInfo } from '@angular/router';

/** Filters and paging only change the query string: those must feel instant, not like a new page. */
export function skipWithinPage({ transition }: ViewTransitionInfo): void {
  const router = inject(Router);
  const target = router.currentNavigation()?.finalUrl;
  const samePage =
    !!target &&
    router.isActive(target, {
      paths: 'exact',
      matrixParams: 'exact',
      queryParams: 'ignored',
      fragment: 'ignored',
    });
  if (samePage) transition.skipTransition();
}
