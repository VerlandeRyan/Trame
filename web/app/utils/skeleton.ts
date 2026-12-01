/** How long a list loads before placeholders replace it: a faster answer never flashes them. */
export const SKELETON_DELAY_MS = 150

/** Rows drawn when the list being replaced was empty. */
export const SKELETON_ROWS = 5

/** Most rows drawn for a long list: the list keeps its height anyway. */
export const SKELETON_MAX_ROWS = 20

/** Covers drawn when a grid being replaced was empty: about three rows on a wide window. */
export const SKELETON_GRID_ITEMS = 24

/** Most covers drawn for a long grid. */
export const SKELETON_MAX_GRID_ITEMS = 48

/**
 * How many placeholders replace a list: one per item it showed (so a list of 3 gives 3), up to
 * `max`, and `fallback` when it showed none.
 */
export function skeletonCount(shown: number, max: number, fallback: number): number {
  return shown > 0 ? Math.min(shown, max) : fallback
}
