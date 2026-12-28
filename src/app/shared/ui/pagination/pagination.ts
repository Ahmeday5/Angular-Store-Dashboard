import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { NumberPipe } from '@core/i18n/format.pipes';
import { MAX_SLOTS, pageSlots } from './page-slots';

/**
 * Pages through a list whose `page` and `size` live in the URL. Pages are real links, so they can
 * be shared or opened in a new tab.
 */
@Component({
  selector: 'app-pagination',
  imports: [NumberPipe, RouterLink, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pagination.html',
  styleUrl: './pagination.scss',
})
export class Pagination {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** Current page, starting at 1. */
  readonly page = input.required<number>();
  readonly pageSize = input.required<number>();
  /** Sizes to choose from. The first is the default and stays out of the URL. */
  readonly pageSizes = input.required<readonly number[]>();
  readonly total = input.required<number>();

  protected readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.total() / this.pageSize())),
  );
  protected readonly from = computed(() => (this.page() - 1) * this.pageSize() + 1);
  protected readonly to = computed(() => Math.min(this.page() * this.pageSize(), this.total()));

  protected readonly slots = computed(() => pageSlots(this.page(), this.pageCount()));
  protected readonly activeSlot = computed(() =>
    this.slots().findIndex(({ page, gap }) => !gap && page === this.page()),
  );
  /** Whether some pages are folded away, so typing a page number is worth offering. */
  protected readonly folded = computed(() => this.pageCount() > MAX_SLOTS);

  protected paramsFor(page: number): Params {
    return { page: page > 1 ? page : null };
  }

  /** The link target, or null at either end of the list. */
  protected linkTo(page: number): [] | null {
    return page >= 1 && page <= this.pageCount() ? [] : null;
  }

  protected jump(field: HTMLInputElement): void {
    const page = Math.min(Math.max(1, Math.round(field.valueAsNumber || 1)), this.pageCount());
    field.value = String(page);
    this.navigate(this.paramsFor(page));
  }

  /** Stays on the page that holds the first item on screen now. */
  protected resize(size: number): void {
    this.navigate({
      size: size === this.pageSizes()[0] ? null : size,
      ...this.paramsFor(Math.floor((this.from() - 1) / size) + 1),
    });
  }

  private navigate(queryParams: Params): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
    });
  }
}
