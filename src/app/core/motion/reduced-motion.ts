const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');

/** Checked on every use, because the setting can change while the page is open. */
export function prefersReducedMotion(): boolean {
  return query?.matches ?? false;
}
