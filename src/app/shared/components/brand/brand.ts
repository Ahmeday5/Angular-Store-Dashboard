import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-brand',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-flex' },
  template: `
    <a
      [routerLink]="link()"
      [attr.aria-label]="suffix() ? 'Halden ' + suffix() : 'Halden'"
      class="d-inline-flex align-items-center gap-2 text-reset text-decoration-none"
    >
      <img src="favicon.svg" alt="" width="32" height="32" />
      <span class="h4 mb-0" [class.d-lg-none]="compact()">Halden</span>
      @if (suffix()) {
        <span class="small opacity-75" [class.d-lg-none]="compact()">{{ suffix() }}</span>
      }
    </a>
  `,
})
export class Brand {
  readonly link = input.required<string>();
  readonly suffix = input<string>();
  /** Shows only the mark from `lg` up. */
  readonly compact = input(false);
}
