import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CategoryNamePipe } from '../../../../shared/pipes/category-name.pipe';
import { CategoryStats } from '../../catalog-stats';

const SHOWN = 12;

@Component({
  selector: 'app-category-chart',
  imports: [CategoryNamePipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'card h-100' },
  template: `
    <div class="card-body p-4">
      <div class="d-flex align-items-start justify-content-between gap-3 mb-3">
        <div>
          <h2 class="h5 mb-1">Category distribution</h2>
          <p class="small text-secondary mb-0">
            Products per category, {{ shown().length }} largest of {{ categories().length }}
          </p>
        </div>
        <a class="small fw-semibold flex-shrink-0" routerLink="/admin/categories">See all</a>
      </div>
      <ul class="list-unstyled mb-0">
        @for (category of shown(); track category.slug) {
          <li>
            <a
              class="bar-row rounded px-2 text-reset text-decoration-none"
              routerLink="/admin/products"
              [queryParams]="{ category: category.slug }"
            >
              <span class="text-truncate">{{ category.slug | categoryName }}</span>
              <span class="d-flex align-items-center gap-2">
                <span class="bar" [style.width.%]="(category.products / largest()) * 88"></span>
                <span class="small fw-semibold tabular">{{ category.products }}</span>
              </span>
            </a>
          </li>
        }
      </ul>
    </div>
  `,
  styles: `
    .bar-row {
      display: grid;
      grid-template-columns: minmax(7rem, 11rem) 1fr;
      align-items: center;
      gap: 1rem;
      min-height: 2.25rem;

      &:hover {
        background: var(--bs-tertiary-bg);
      }
    }

    .bar {
      height: 0.875rem;
      border-radius: 0 4px 4px 0;
      background: var(--app-chart);
    }
  `,
})
export class CategoryChart {
  /** Most products first. */
  readonly categories = input.required<readonly CategoryStats[]>();

  protected readonly shown = computed(() => this.categories().slice(0, SHOWN));
  protected readonly largest = computed(() => this.categories()[0]?.products ?? 1);
}
