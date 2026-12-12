/** Area a crest covers in the square box; round crests take about 78% of the box. */
const TARGET_AREA = 0.78 * 0.78

/**
 * Width and height of a crest with the given aspect ratio in a square box (relative to the box, 0–1). Every crest covers the same
 * area, so tall and wide crests look equally big to the eye; none overflows the box.
 */
export function crestFit(aspect: number): { width: number; height: number } {
  const width = Math.sqrt(TARGET_AREA * aspect)
  const height = Math.sqrt(TARGET_AREA / aspect)
  if (height > 1) return { width: aspect, height: 1 }
  if (width > 1) return { width: 1, height: 1 / aspect }
  return { width, height }
}
