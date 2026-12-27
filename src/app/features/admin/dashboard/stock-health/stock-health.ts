import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StockLevel } from '../../../../core/utils/stock';

const LEVELS: readonly { level: StockLevel; label: string; tone: string; icon: string }[] = [
  { level: 'healthy', label: 'More than 10 units', tone: 'success', icon: 'bi-check-circle-fill' },
  { level: 'low', label: '1 to 10 units', tone: 'warning', icon: 'bi-exclamation-triangle-fill' },
  { level: 'out', label: 'Out of stock', tone: 'danger', icon: 'bi-x-circle-fill' },
];

@Component({
  selector: 'app-stock-health',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'card' },
  template: `
    <div class="card-body p-4">
      <div class="d-flex align-items-start justify-content-between gap-3 mb-3">
        <div>
          <h2 class="h5 mb-1">Stock health</h2>
          <p class="small text-secondary mb-0">Products by units left</p>
        </div>
        <a
          class="small fw-semibold flex-shrink-0"
          routerLink="/admin/products"
          [queryParams]="{ sort: 'stock-asc' }"
          >Lowest first</a
        >
      </div>
      <div class="segments rounded-pill overflow-hidden mb-3" aria-hidden="true">
        @for (segment of segments(); track segment.level) {
          @if (segment.count > 0) {
            <span class="bg-{{ segment.tone }}" [style.flex-grow]="segment.count"></span>
          }
        }
      </div>
      <dl class="mb-0">
        @for (segment of segments(); track segment.level) {
          <div class="d-flex justify-content-between py-1">
            <dt class="fw-normal">
              <i class="bi {{ segment.icon }} text-{{ segment.tone }} me-2" aria-hidden="true"></i
              >{{ segment.label }}
            </dt>
            <dd class="fw-semibold tabular mb-0">{{ segment.count }}</dd>
          </div>
        }
      </dl>
    </div>
  `,
  styles: `
    .segments {
      display: flex;
      gap: 2px;
      height: 0.5rem;
    }
  `,
})
export class StockHealth {
  readonly levels = input.required<Record<StockLevel, number>>();

  protected readonly segments = computed(() =>
    LEVELS.map((item) => ({ ...item, count: this.levels()[item.level] })),
  );
}
