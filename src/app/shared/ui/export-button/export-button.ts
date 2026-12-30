import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Observable } from 'rxjs';
import { toDateText } from '@core/dates/date-text';
import { ToastService } from '@core/feedback/toast.service';
import { CsvRow, downloadCsv } from '@core/files/csv';
import { messageKeyOf } from '@core/http/api-error';

/** Saves a table as a CSV file, which Excel opens. */
@Component({
  selector: 'app-export-button',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './export-button.html',
})
export class ExportButton {
  private readonly toasts = inject(ToastService);
  private readonly transloco = inject(TranslocoService);
  private readonly destroyRef = inject(DestroyRef);

  /** The start of the file name. */
  readonly name = input.required<string>();
  /** Loads the rows. The first one holds the column names. */
  readonly rows = input.required<() => Observable<readonly CsvRow[]>>();

  protected readonly busy = signal(false);

  protected export(): void {
    this.busy.set(true);
    this.rows()()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.busy.set(false);
          downloadCsv(`${this.name()}-${toDateText(new Date())}.csv`, rows);
        },
        error: (error: unknown) => {
          this.busy.set(false);
          this.toasts.show(this.transloco.translate(messageKeyOf(error)), 'danger');
        },
      });
  }
}
