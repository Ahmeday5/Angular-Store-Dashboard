import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Brand } from '../../shared/components/brand/brand';
import { StorefrontHeader } from './storefront-header/storefront-header';

@Component({
  selector: 'app-storefront-layout',
  imports: [Brand, RouterLink, RouterOutlet, StorefrontHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './storefront-layout.html',
  styleUrl: './storefront-layout.scss',
})
export class StorefrontLayout {
  protected skipTo(target: HTMLElement, event: Event): void {
    event.preventDefault();
    target.focus();
  }
}
