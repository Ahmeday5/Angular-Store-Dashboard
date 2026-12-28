import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Brand } from '@shared/ui/brand/brand';
import { FOOTER_GROUPS } from './footer-links';
import { StorefrontHeader } from './storefront-header/storefront-header';

@Component({
  selector: 'app-storefront-layout',
  imports: [Brand, RouterLink, RouterOutlet, StorefrontHeader, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './storefront-layout.html',
  styleUrl: './storefront-layout.scss',
})
export class StorefrontLayout {
  protected readonly groups = FOOTER_GROUPS;

  protected skipTo(target: HTMLElement, event: Event): void {
    event.preventDefault();
    target.focus();
  }
}
