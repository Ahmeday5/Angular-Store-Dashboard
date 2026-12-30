import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

/** Switches between the table and the board of orders. */
@Component({
  selector: 'app-order-views',
  imports: [RouterLink, RouterLinkActive, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './order-views.html',
})
export class OrderViews {
  protected readonly views = [
    { path: '/admin/orders', icon: 'bi-table', label: 'admin.orders.table' },
    { path: '/admin/orders/board', icon: 'bi-kanban', label: 'admin.nav.board' },
  ];
}
