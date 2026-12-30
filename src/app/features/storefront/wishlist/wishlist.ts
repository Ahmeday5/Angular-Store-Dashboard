import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { WishlistStore } from '@domain/wishlist/wishlist.store';
import { Reveal } from '@shared/motion/reveal';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { ProductLine } from '../components/product-line/product-line';
import { ShopActions } from '../shop-actions';

@Component({
  selector: 'app-wishlist',
  imports: [
    EmptyState,
    ErrorState,
    PageHeader,
    ProductLine,
    Reveal,
    RouterLink,
    Skeleton,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './wishlist.html',
})
export class Wishlist {
  protected readonly wishlist = inject(WishlistStore);
  protected readonly actions = inject(ShopActions);
}
