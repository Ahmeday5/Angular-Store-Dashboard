import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { MoneyPipe, PluralPipe } from '@core/i18n/format.pipes';
import { CategorySales as Sales } from '@domain/orders/sales-report';
import { TermPipe } from '@shared/catalog/term.pipe';

const SHOWN = 6;

@Component({
  selector: 'app-category-sales',
  imports: [MoneyPipe, PluralPipe, TermPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'card h-100' },
  templateUrl: './category-sales.html',
  styleUrl: './category-sales.scss',
})
export class CategorySales {
  /** Highest revenue first. */
  readonly categories = input.required<readonly Sales[]>();

  protected readonly shown = computed(() => this.categories().slice(0, SHOWN));
  protected readonly highest = computed(() => this.categories()[0]?.revenue || 1);
}
