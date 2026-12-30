import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { debounceTime, distinctUntilChanged, map, of } from 'rxjs';
import { loadable } from '@core/http/loadable';
import { MoneyPipe } from '@core/i18n/format.pipes';
import { ProductSummary } from '@domain/catalog/product.model';
import { ProductsService } from '@domain/catalog/products.service';
import { TermPipe } from '@shared/catalog/term.pipe';
import { ImageFallback } from '@shared/directives/image-fallback';

const COUNT = 6;
const MIN_LENGTH = 2;

/** Product search with suggestions while typing. */
@Component({
  selector: 'app-search-box',
  imports: [ImageFallback, MoneyPipe, TermPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './search-box.html',
  styleUrl: './search-box.scss',
  host: { class: 'd-block', '(focusout)': 'onFocusOut($event)' },
})
export class SearchBox {
  private readonly catalog = inject(ProductsService);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');

  /** Keeps the ids of two boxes on one page apart. */
  readonly name = input.required<string>();
  /** The visitor has gone somewhere. */
  readonly done = output<void>();

  protected readonly term = signal('');
  private readonly searched = toSignal(
    toObservable(this.term).pipe(
      map((term) => term.trim()),
      debounceTime(200),
      distinctUntilChanged(),
    ),
    { initialValue: '' },
  );
  private readonly results = loadable(
    this.searched,
    (search) =>
      search.length < MIN_LENGTH
        ? of(null)
        : this.catalog.getProducts({ search, page: 1, pageSize: COUNT }),
    { keepPrevious: true },
  );

  private readonly dismissed = signal(false);
  protected readonly suggestions = computed(() => {
    const state = this.results.state();
    const typed = this.term().trim().length >= MIN_LENGTH && !this.dismissed();
    return typed && state.status === 'ready' ? state.data : null;
  });
  /** Which row the arrow keys are on: -1 is the field itself, and the last one shows everything. */
  protected readonly active = linkedSignal({ source: this.suggestions, computation: () => -1 });

  protected type(term: string): void {
    this.dismissed.set(false);
    this.term.set(term);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const found = this.suggestions();
    if (!found) return;
    const rows = found.products.length + (found.total > 0 ? 1 : 0);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      // One more position than rows, for the field.
      this.active.update((active) => ((active + 1 + step + rows + 1) % (rows + 1)) - 1);
    } else if (event.key === 'Escape') {
      // Only closes the list, and not the menu it is in.
      event.preventDefault();
      event.stopPropagation();
      this.dismissed.set(true);
    }
  }

  protected submit(event: Event): void {
    event.preventDefault();
    const product = this.active() >= 0 && this.suggestions()?.products.at(this.active());
    if (product) this.open(product);
    else this.showAll();
  }

  protected open({ id }: ProductSummary): void {
    this.leave();
    void this.router.navigate(['/shop/product', id]);
  }

  protected showAll(): void {
    const q = this.term().trim();
    this.leave();
    void this.router.navigate(['/shop/products'], { queryParams: { q: q || null } });
  }

  protected onFocusOut({ relatedTarget }: FocusEvent): void {
    if (!this.host.contains(relatedTarget as Node | null)) this.dismissed.set(true);
  }

  private leave(): void {
    this.term.set('');
    this.field().nativeElement.blur();
    this.done.emit();
  }
}
