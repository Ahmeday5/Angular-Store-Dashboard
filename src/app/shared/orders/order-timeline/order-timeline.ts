import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { DayPipe } from '@core/i18n/format.pipes';
import { Order } from '@domain/orders/order.model';

interface Step {
  /** Also the name of its translation. */
  name: 'placed' | 'shipped' | 'delivered' | 'cancelled';
  icon: string;
  at: string | null;
}

/** Where an order is on its way, and when it got there. */
@Component({
  selector: 'app-order-timeline',
  imports: [DayPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './order-timeline.html',
  styleUrl: './order-timeline.scss',
  host: { class: 'd-block' },
})
export class OrderTimeline {
  readonly order = input.required<Order>();

  protected readonly steps = computed<Step[]>(() => {
    const { placedAt, shippedAt, deliveredAt, cancelledAt, status } = this.order();
    const placed: Step = { name: 'placed', icon: 'bi-bag-check', at: placedAt };
    if (status === 'cancelled') {
      return [placed, { name: 'cancelled', icon: 'bi-x-lg', at: cancelledAt }];
    }
    return [
      placed,
      { name: 'shipped', icon: 'bi-truck', at: shippedAt },
      { name: 'delivered', icon: 'bi-house-check', at: deliveredAt },
    ];
  });
}
