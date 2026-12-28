import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-brand',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-flex' },
  templateUrl: './brand.html',
  styleUrl: './brand.scss',
})
export class Brand {
  readonly link = input.required<string>();
  readonly suffix = input<string>();
  /** Shows only the mark from `lg` up. */
  readonly compact = input(false);
}
