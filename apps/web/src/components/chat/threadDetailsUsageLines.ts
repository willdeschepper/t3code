/**
 * Thread details show each usage limit as a thin label · bar · value line instead of a filled pill.
 * Set to false to go back to upstream's pills.
 */
export const USAGE_LIMIT_LINES: boolean = true;

/** The expanded limits lay out on the section's three columns so their bars line up. */
export const USAGE_LIMIT_LINES_PANEL_CLASS = USAGE_LIMIT_LINES
  ? "grid grid-cols-[auto_minmax(3rem,1fr)_auto] gap-x-3 gap-y-0 px-0"
  : undefined;
