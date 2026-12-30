import { ChangeDetectionStrategy, Component, computed, inject, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { loadable } from '@core/http/loadable';
import { CartStore } from '@domain/cart/cart.store';
import {
  byDiscount,
  byRating,
  inStock,
  onePerCategory,
  summarizeCategories,
} from '@domain/catalog/catalog-selections';
import { catalogStats } from '@domain/catalog/catalog-stats';
import { ProductSummary } from '@domain/catalog/product.model';
import { ProductsService } from '@domain/catalog/products.service';
import { WishlistStore } from '@domain/wishlist/wishlist.store';
import { Reveal } from '@shared/motion/reveal';
import { AnimatedNumber } from '@shared/ui/animated-number/animated-number';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { CategoryTile } from '../components/category-tile/category-tile';
import { ProductGrid } from '../components/product-grid/product-grid';
import { RecentlyViewed } from '../components/recently-viewed/recently-viewed';
import { ProductPhotoTransition } from '../product-photo-transition';
import { CategoryRibbon } from './category-ribbon/category-ribbon';
import { HomeHero } from './home-hero/home-hero';
import { HomePromos } from './home-promos/home-promos';

/** Categories whose photos carry the hero. */
const HERO_CATEGORIES = ['furniture', 'womens-bags', 'mens-watches'];
const FEATURED_COUNT = 8;
const SUGGESTED_COUNT = 4;

@Component({
  selector: 'app-home',
  imports: [
    AnimatedNumber,
    CategoryRibbon,
    CategoryTile,
    ErrorState,
    HomeHero,
    HomePromos,
    ProductGrid,
    RecentlyViewed,
    Reveal,
    RouterLink,
    Skeleton,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.html',
})
export class Home {
  private readonly catalog = inject(ProductsService);
  private readonly cart = inject(CartStore);
  private readonly wishlist = inject(WishlistStore);
  private readonly transition = inject(ProductPhotoTransition);

  protected readonly products = loadable(
    this.catalog.version,
    () => this.catalog.getAllProducts(),
    { keepPrevious: true },
  );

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
  protected readonly categories = computed(() => summarizeCategories(this.all()));
  protected readonly popularCategories = computed(() => this.categories().slice(0, 6));
  protected readonly stats = computed(() => {
    const { products, units, averageRating } = catalogStats(this.all());
    return [
      { label: 'home.statProducts', value: products, kind: 'number' as const },
      { label: 'home.statCategories', value: this.categories().length, kind: 'number' as const },
      { label: 'home.statRating', value: averageRating, kind: 'decimal' as const },
      { label: 'home.statStock', value: units, kind: 'number' as const },
    ];
  });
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

  /** The title and summary are translation keys. */
  protected readonly suggestions = computed(() =>
    this.matches().length > 0
      ? {
          title: 'home.suggestedCart',
          summary: 'home.suggestedCartBody',
          products: this.matches(),
        }
      : {
          title: 'home.suggestedDeals',
          summary: 'home.suggestedDealsBody',
          products: byDiscount(this.available()).slice(0, SUGGESTED_COUNT),
        },
  );

  protected openProduct({ product, photo }: { product: ProductSummary; photo: HTMLElement }): void {
    this.transition.start(product, photo);
  }
}
