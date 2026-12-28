/** A page number, or a gap that jumps to the page in its middle. */
export interface PageSlot {
  page: number;
  gap: boolean;
}

/** With more pages than this, some are folded into gaps. */
export const MAX_SLOTS = 7;

/**
 * The first page, the last, and those around the current one. There are always the same number of
 * slots, so the buttons stay under the pointer while paging.
 */
export function pageSlots(current: number, last: number): PageSlot[] {
  if (last <= MAX_SLOTS) return range(1, last);
  if (current <= 4) return [...range(1, 5), gap(5, last), ...range(last, last)];
  if (current >= last - 3) return [...range(1, 1), gap(1, last - 4), ...range(last - 4, last)];
  return [
    ...range(1, 1),
    gap(1, current - 1),
    ...range(current - 1, current + 1),
    gap(current + 1, last),
    ...range(last, last),
  ];
}

function range(from: number, to: number): PageSlot[] {
  return Array.from({ length: to - from + 1 }, (_, i) => ({ page: from + i, gap: false }));
}

function gap(after: number, before: number): PageSlot {
  return { page: Math.round((after + before) / 2), gap: true };
}
