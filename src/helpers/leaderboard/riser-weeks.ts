/** A week's id in the risers page address: its newer snapshot's UTC date, such as `2026-12-14`. */
export function weekId(takenAt: string): string {
  return takenAt.slice(0, 10)
}
