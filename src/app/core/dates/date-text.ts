/** `2026-01-31` in the visitor's own time zone, as date fields and the API use it. */
export function toDateText(date: Date): string {
  const [month, day] = [date.getMonth() + 1, date.getDate()].map((part) =>
    String(part).padStart(2, '0'),
  );
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Midnight on that day, or null when there is no such day. */
export function parseDateText(text: string | undefined): Date | null {
  const parts = /^(\d{4})-(\d\d)-(\d\d)$/.exec(text ?? '');
  if (!parts) return null;
  // `new Date('2026-01-31')` would be the day before in America.
  const date = new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]));
  return toDateText(date) === text ? date : null;
}
