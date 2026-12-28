import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { loadable } from '@core/http/loadable';
import { LanguageStore } from '@core/i18n/language.store';
import { ProductsService } from '@domain/catalog/products.service';
import { AdminOrdersStore } from '@domain/orders/admin-orders.store';
import { ADMIN_LINKS } from '../admin-links';

interface Result {
  label: string;
  note?: string;
  icon: string;
  path: string;
}

interface Group {
  /** Translation key. */
  label: string;
  results: (Result & { index: number })[];
}

const PER_GROUP = 5;

/** Finds pages, orders and products from the keyboard. Opens with Ctrl+K or Cmd+K. */
@Component({
  selector: 'app-quick-search',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './quick-search.html',
  styleUrl: './quick-search.scss',
  host: { '(document:keydown)': 'openFromKeyboard($event)' },
})
export class QuickSearch {
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private readonly language = inject(LanguageStore);
  private readonly orders = inject(AdminOrdersStore);
  private readonly catalog = inject(ProductsService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  private readonly products = loadable(signal(null), () => this.catalog.getAllProducts());

  protected readonly term = signal('');

  protected readonly groups = computed<Group[]>(() => {
    this.language.language(); // Page names change with the language.
    const term = this.term().trim().toLowerCase();
    const matches = (...texts: string[]) => texts.some((text) => text.toLowerCase().includes(term));

    const pages = ADMIN_LINKS.map(({ label, path, icon }): Result => ({
      label: this.transloco.translate(label),
      path,
      icon,
    })).filter(({ label }) => matches(label));

    const orders = this.orders.state();
    const products = this.products.state();
    const found: { label: string; results: Result[] }[] = [
      { label: 'admin.search.pages', results: pages },
      {
        label: 'admin.search.orders',
        results: (term && orders.status === 'ready' ? orders.data : [])
          .filter(({ id, customer }) => matches(id, customer.name, customer.email))
          .slice(0, PER_GROUP)
          .map(({ id, customer }) => ({
            label: id,
            note: customer.name,
            icon: 'bi-receipt',
            path: `/admin/orders/${id}`,
          })),
      },
      {
        label: 'admin.search.products',
        results: (term && products.status === 'ready' ? products.data : [])
          .filter(({ title, brand }) => matches(title, brand ?? ''))
          .slice(0, PER_GROUP)
          .map(({ id, title, brand }) => ({
            label: title,
            note: brand,
            icon: 'bi-box-seam',
            path: `/admin/products/${id}`,
          })),
      },
    ];

    let index = 0;
    return found
      .filter(({ results }) => results.length > 0)
      .map(({ label, results }) => ({
        label,
        results: results.map((result) => ({ ...result, index: index++ })),
      }));
  });

  private readonly results = computed(() => this.groups().flatMap((group) => group.results));

  /** Back to the first result whenever the list changes. */
  protected readonly active = linkedSignal({ source: this.groups, computation: () => 0 });

  open(): void {
    this.term.set('');
    this.dialog().nativeElement.showModal();
  }

  protected openFromKeyboard(event: KeyboardEvent): void {
    if (event.code !== 'KeyK' || !(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    if (!this.dialog().nativeElement.open) this.open();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const count = this.results().length;
    if (event.key === 'Enter') {
      event.preventDefault();
      const result = this.results()[this.active()];
      if (result) this.go(result);
    } else if (count > 0 && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      this.active.update((index) => (index + step + count) % count);
    }
  }

  protected go({ path }: Result): void {
    this.dialog().nativeElement.close();
    void this.router.navigateByUrl(path);
  }

  protected closeOnBackdrop(event: Event): void {
    const dialog = this.dialog().nativeElement;
    if (event.target === dialog) dialog.close();
  }
}
