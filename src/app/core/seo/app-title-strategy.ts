import { inject, Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { PageMetadata } from './page-metadata.service';

/** Applies the route's `title` and, when there is one, its `description` data. */
@Injectable()
export class AppTitleStrategy extends TitleStrategy {
  private readonly metadata = inject(PageMetadata);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    let route: ActivatedRouteSnapshot = snapshot.root;
    while (route.firstChild) route = route.firstChild;
    this.metadata.set(this.buildTitle(snapshot), route.data['description'] as string | undefined);
  }
}
