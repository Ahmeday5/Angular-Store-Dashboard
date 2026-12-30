import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { filter, map, startWith } from 'rxjs';
import { loadable } from '@core/http/loadable';
import { CompareStore } from '@domain/catalog/compare.store';
import { ProductsService } from '@domain/catalog/products.service';
import { ImageFallback } from '@shared/directives/image-fallback';

const COMPARE_PATH = '/shop/compare';

/** The products picked so far, at the bottom of every page but the one that compares them. */
@Component({
  selector: 'app-compare-bar',
  imports: [ImageFallback, RouterLink, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './compare-bar.html',
  styleUrl: './compare-bar.scss',
})
export class CompareBar {
  private readonly router = inject(Router);
  private readonly catalog = inject(ProductsService);
  protected readonly compare = inject(CompareStore);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.url),
      startWith(this.router.url),
    ),
    { requireSync: true },
  );
  private readonly products = loadable(this.compare.ids, (ids) => this.catalog.getByIds(ids), {
    keepPrevious: true,
  });

  protected readonly path = COMPARE_PATH;
  protected readonly items = computed(() => {
    const state = this.products.state();
    if (state.status !== 'ready' || this.url().startsWith(COMPARE_PATH)) return [];
    // The list on screen can be older than the choice while the new one loads.
    return state.data.filter(({ id }) => this.compare.has(id));
  });
}
