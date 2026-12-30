/** Collects the values of a query built in parts. Values never become part of the SQL text. */
export class Params {
  readonly values: unknown[] = [];

  add(value: unknown): string {
    this.values.push(value);
    return `?${this.values.length}`;
  }
}

/** Case-insensitive search. `LIKE` is limited to 50 bytes on D1, or 25 Arabic letters. */
export function contains(columns: readonly string[], term: string, params: Params): string {
  const value = params.add(term.toLowerCase());
  return `(${columns.map((column) => `instr(lower(${column}), ${value}) > 0`).join(' OR ')})`;
}

export function where(conditions: readonly string[]): string {
  return conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
}

export function toDollars(cents: number): number {
  return cents / 100;
}

export function toIso(time: number): string {
  return new Date(time).toISOString();
}
