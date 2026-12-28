/** The `page` query parameter, or 1 when it is missing or makes no sense. */
export function parsePage(value: string | undefined): number {
  return Math.max(1, Math.floor(Number(value)) || 1);
}

/** The `size` query parameter, or the first size on offer. Other sizes are refused. */
export function parsePageSize(value: string | undefined, sizes: readonly number[]): number {
  return sizes.find((size) => String(size) === value) ?? sizes[0];
}
