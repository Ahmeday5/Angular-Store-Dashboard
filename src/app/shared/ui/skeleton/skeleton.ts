import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Loading placeholder. `products` matches the product grid, `rows` suits tables and lists. */
@Component({
  selector: 'app-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './skeleton.html',
  styleUrl: './skeleton.scss',
  host: { role: 'status', class: 'd-block' },
})
export class Skeleton {
  readonly variant = input<'products' | 'rows'>('rows');
  readonly count = input(4);

  protected readonly items = computed(() => Array.from({ length: this.count() }, (_, i) => i));
}
