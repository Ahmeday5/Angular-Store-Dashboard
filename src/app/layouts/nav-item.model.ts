export interface NavItem {
  /** Translation key. */
  label: string;
  path: string;
  /** Bootstrap Icons class, e.g. `bi-grid`. */
  icon: string;
  /** Only highlight on an exact URL match. */
  exact?: boolean;
}
