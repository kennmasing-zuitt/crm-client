/** One LTable column. `numeric` right-aligns with tabular figures; `wide` hides under 960 px. */
export interface Column {
  key: string;
  label: string;
  numeric?: boolean;
  wide?: boolean;
}
