/**
 * The site logo, as drawn beside the address on every card. `GITSCOUT_MARK_SVG` is the line mark in a 64-unit
 * box, painted with `currentColor`; `GITSCOUT_MARK_PIXELS` is the same mark in blocks for the pixel card.
 */
export const GITSCOUT_MARK_SVG =
  '<rect x="3" y="3" width="58" height="58" rx="13" fill="none" stroke="currentColor" stroke-width="5"/>' +
  '<circle cx="32" cy="27" r="11" fill="none" stroke="currentColor" stroke-width="5"/>' +
  '<circle cx="22" cy="47" r="3.6" fill="currentColor"/>' +
  '<circle cx="32" cy="47" r="3.6" fill="currentColor"/>' +
  '<circle cx="42" cy="47" r="3.6" fill="currentColor"/>'

export const GITSCOUT_MARK_PIXELS = [
  ".#######.",
  "#..###..#",
  "#.#...#.#",
  "#..###..#",
  "#.......#",
  "#.#.#.#.#",
  ".#######."
] as const

/** Filled cells of the pixel mark, as [column, row] pairs. */
export const GITSCOUT_MARK_CELLS = GITSCOUT_MARK_PIXELS.flatMap((row, y) =>
  [...row].flatMap((cell, x) => (cell === "#" ? [[x, y] as const] : []))
)
