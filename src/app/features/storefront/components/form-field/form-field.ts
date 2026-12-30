import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';

/** A text field with its label and error. Its texts are those of the checkout fields. */
@Component({
  selector: 'app-form-field',
  imports: [ReactiveFormsModule, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './form-field.html',
  styleUrl: './form-field.scss',
  host: { class: 'd-block mb-3' },
})
export class FormField {
  /** The name of the translations, and part of the id. */
  readonly name = input.required<string>();
  readonly control = input.required<FormControl<string>>();
  readonly type = input('text');
  readonly autocomplete = input('off');
  /** Shows the error once the form was sent, or the field was left. */
  readonly submitted = input(false);

  protected showError(): boolean {
    return this.control().invalid && (this.control().touched || this.submitted());
  }
}
