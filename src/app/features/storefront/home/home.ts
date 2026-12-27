import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductSummary } from '../../../core/models/product.model';
import { ProductsService } from '../../../core/services/products.service';
import { CartStore } from '../../../core/state/cart.store';
import { WishlistStore } from '../../../core/state/wishlist.store';
import { loadable } from '../../../core/utils/loadable';
import { ErrorState } from '../../../shared/components/error-state/error-state';
import { Skeleton } from '../../../shared/components/skeleton/skeleton';
import {
  byDiscount,
  byRating,
  inStock,
  onePerCategory,
  summarizeCategories,
} from '../catalog-selections';
import { CategoryTile } from '../components/category-tile/category-tile';
import { ProductGrid } from '../components/product-grid/product-grid';
import { HomeHero } from './home-hero/home-hero';
import { HomePromos } from './home-promos/home-promos';

/** Categories whose photos carry the hero. */
const HERO_CATEGORIES = ['furniture', 'womens-bags', 'mens-watches'];
const FEATURED_COUNT = 8;
const SUGGESTED_COUNT = 4;

@Component({
  selector: 'app-home',
  imports: [CategoryTile, ErrorState, HomeHero, HomePromos, ProductGrid, RouterLink, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.html',
})
export class Home {
  private readonly catalog = inject(ProductsService);
  private readonly cart = inject(CartStore);
  private readonly wishlist = inject(WishlistStore);

  protected readonly products = loadable(signal(null), () => this.catalog.getAllProducts());

  private readonly all = computed<readonly ProductSummary[]>(() => {
    const state = this.products.state();
    return state.status === 'ready' ? state.data : [];
  });
  private readonly available = computed(() => inStock(this.all()));
  private readonly topRated = computed(() => byRating(this.available()));

  protected readonly heroProducts = computed(() =>
    HERO_CATEGORIES.flatMap(
      (category) => this.topRated().find((product) => product.category === category) ?? [],
    ),
  );
  protected readonly featured = computed(() =>
    onePerCategory(this.topRated()).slice(0, FEATURED_COUNT),
  );
  protected readonly categories = computed(() => summarizeCategories(this.all()).slice(0, 6));
  protected readonly bestDeal = computed(() => byDiscount(this.available()).at(0));
  protected readonly topFragrance = computed(() =>
    this.topRated().find((product) => product.category === 'fragrances'),
  );

  /**
   * Top-rated products from categories the shopper has saved or added to the cart. Those are read
   * once, so the section does not reshuffle under the pointer when something is added from it.
   */
  private readonly matches = computed(() => {
    const picked = untracked(() => [
      ...this.wishlist.products(),
      ...this.cart.lines().map((line) => line.product),
    ]);
    const ids = new Set(picked.map((product) => product.id));
    const categories = new Set(picked.map((product) => product.category));
    return this.topRated()
      .filter((product) => categories.has(product.category) && !ids.has(product.id))
      .slice(0, SUGGESTED_COUNT);
  });

  protected readonly suggestions = computed(() =>
    this.matches().length > 0
      ? {
          title: 'You might also like',
          summary: 'Based on your cart and wishlist',
          products: this.matches(),
        }
      : {
          title: 'Best deals right now',
          summary: 'The biggest discounts in the store',
          products: byDiscount(this.available()).slice(0, SUGGESTED_COUNT),
        },
  );
}
