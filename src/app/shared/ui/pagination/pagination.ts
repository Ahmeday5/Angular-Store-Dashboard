import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { NumberPipe } from '@core/i18n/format.pipes';

type PageSlot = { page: number } | { gapAfter: number };

@Component({
  selector: 'app-pagination',
  imports: [NumberPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pagination.html',
})
export class Pagination {
  /** Current page, starting at 1. */
  readonly page = model.required<number>();
  readonly pageSize = input.required<number>();
  readonly total = input.required<number>();

  protected readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.total() / this.pageSize())),
  );
  protected readonly from = computed(() => (this.page() - 1) * this.pageSize() + 1);
  protected readonly to = computed(() => Math.min(this.page() * this.pageSize(), this.total()));

  /** First, last, and the pages around the current one, with gaps between them. */
  protected readonly slots = computed<PageSlot[]>(() => {
    const last = this.pageCount();
    const current = this.page();
    const pages = [...new Set([1, current - 1, current, current + 1, last])].filter(
      (page) => page >= 1 && page <= last,
    );

    return pages.flatMap((page, i): PageSlot[] => {
      const previous = pages[i - 1] ?? page - 1;
      if (page - previous === 2) return [{ page: page - 1 }, { page }];
      return page - previous > 2 ? [{ gapAfter: previous }, { page }] : [{ page }];
    });
  });

  protected goTo(page: number): void {
    if (page >= 1 && page <= this.pageCount()) this.page.set(page);
  }
}
