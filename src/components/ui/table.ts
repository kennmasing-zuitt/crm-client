/**
 * One LTable column. `numeric` right-aligns with tabular figures; `wide` hides under 960 px;
 * `narrow` caps a long-text column (email, domain) at --cell-max-narrow so it truncates first
 * and the table fits its pane.
 */
export interface Column {
  key: string;
  label: string;
  numeric?: boolean;
  wide?: boolean;
  narrow?: boolean;
}
