import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

/** Loading placeholder shaped like the content it stands in for. */
@Component({
  selector: 'app-skeleton',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './skeleton.html',
  styleUrl: './skeleton.scss',
  host: { role: 'status', class: 'd-block' },
})
export class Skeleton {
  /** `products` matches the product grid, `product` its page, `dashboard` the admin overview. */
  readonly variant = input<'products' | 'product' | 'dashboard' | 'rows'>('rows');
  readonly count = input(4);

  protected readonly items = computed(() => Array.from({ length: this.count() }, (_, i) => i));
}
