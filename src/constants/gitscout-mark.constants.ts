/**
 * The site logo, as drawn beside the address on every card. `GITSCOUT_MARK_SVG` is the one-colour mark in a 64-unit
 * box, painted with `currentColor`; `GITSCOUT_MARK_PIXELS` is the same mark in blocks for the pixel card.
 */
export const GITSCOUT_MARK_SVG =
  '<path d="M3.5 19L9 17.5V41zM60.5 19L55 17.5V41z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>' +
  '<path fill-rule="evenodd" d="M21 5h22a7 7 0 0 1 7 7v40a7 7 0 0 1-7 7H21a7 7 0 0 1-7-7V12a7 7 0 0 1 7-7zM20 25a12 12 0 1 0 24 0a12 12 0 1 0-24 0zM19.7 48a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0-6.6 0zM28.7 48a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0-6.6 0zM37.7 48a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0-6.6 0z" fill="currentColor"/>' +
  '<circle cx="32" cy="21.5" r="4.6" fill="currentColor"/>' +
  '<path d="M24.2 31c2-2.4 4.5-3.2 7.8-3.2s5.8.8 7.8 3.2a9.8 9.8 0 0 1-15.6 0z" fill="currentColor"/>'

export const GITSCOUT_MARK_PIXELS = [
  "..#####..",
  "#.#...#.#",
  "#.#.#.#.#",
  "#.#...#.#",
  "..#####..",
  "..#.#.#..",
  "..#####.."
] as const

/** Filled cells of the pixel mark, as [column, row] pairs. */
export const GITSCOUT_MARK_CELLS = GITSCOUT_MARK_PIXELS.flatMap((row, y) =>
  [...row].flatMap((cell, x) => (cell === "#" ? [[x, y] as const] : []))
)
