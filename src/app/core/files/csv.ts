export type CsvRow = readonly (string | number | null | undefined)[];

/** A table that Excel and Google Sheets open. */
export function toCsv(rows: readonly CsvRow[]): string {
  return rows.map((row) => row.map(cell).join(',')).join('\r\n');
}

/** Saves the table as a file. The mark at the start makes Excel read Arabic correctly. */
export function downloadCsv(name: string, rows: readonly CsvRow[]): void {
  const url = URL.createObjectURL(
    new Blob(['\uFEFF', toCsv(rows)], { type: 'text/csv;charset=utf-8' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // Some browsers start reading only after the click has been handled.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function cell(value: CsvRow[number]): string {
  if (typeof value === 'number') return String(value);
  // A customer's name such as `=HYPERLINK(...)` would run as a formula.
  const text = (value ?? '').replace(/^(?=[=+\-@\t\r])/, "'");
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
