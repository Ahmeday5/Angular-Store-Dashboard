import { inject, Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { PageMetadata } from './page-metadata.service';

/** Route titles and `description` data are translation keys. */
@Injectable()
export class AppTitleStrategy extends TitleStrategy {
  private readonly metadata = inject(PageMetadata);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    let route: ActivatedRouteSnapshot = snapshot.root;
    while (route.firstChild) route = route.firstChild;
    this.metadata.set({
      titleKey: this.buildTitle(snapshot),
      descriptionKey: route.data['description'] as string | undefined,
    });
  }
}
