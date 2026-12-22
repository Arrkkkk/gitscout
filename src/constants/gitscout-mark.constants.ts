/**
 * The site mascot, as drawn beside the address on every card. `GITSCOUT_MARK_PIXELS` is the drawing in blocks for the
 * pixel card; `GITSCOUT_MARK_PATH` is the same outline in a box of one unit per block, to fill with `evenodd`.
 */
export const GITSCOUT_MARK_PIXELS = [
  "....#.",
  ".####.",
  "######",
  "#.##.#",
  "######",
  ".#..#."
] as const

export const GITSCOUT_MARK_VIEW_BOX = "0 0 6 6"

export const GITSCOUT_MARK_PATH = "M4 0h1v2h1v3H5v1H4V5H2v1H1V5H0V2h1V1h3zM1 3v1h1V3zM4 3v1h1V3z"

/** The mark as SVG markup for the string-built badges, painted with `currentColor`. */
export const GITSCOUT_MARK_SVG = `<path fill-rule="evenodd" d="${GITSCOUT_MARK_PATH}" fill="currentColor"/>`

/** Filled cells of the pixel mark, as [column, row] pairs. */
export const GITSCOUT_MARK_CELLS = GITSCOUT_MARK_PIXELS.flatMap((row, y) =>
  [...row].flatMap((cell, x) => (cell === "#" ? [[x, y] as const] : []))
)
