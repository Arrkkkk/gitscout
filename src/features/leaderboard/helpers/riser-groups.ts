import type { RiserEntry } from "@/types/player.types"

/** The smallest gain of each section on the risers page, biggest first. */
const RISER_GROUP_MINS = [10, 5, 2, 1] as const

export type RiserGroup = {
  min: number
  /** The section's biggest gain; null for the open-ended top section. */
  max: number | null
  entries: RiserEntry[]
}

/** Risers in sections by gain (10+, 5-9, 2-4, 1), each by new rating; empty sections are left out. */
export function groupRisers(entries: readonly RiserEntry[]): RiserGroup[] {
  return RISER_GROUP_MINS.flatMap((min, index) => {
    const above = RISER_GROUP_MINS[index - 1]
    const max = above === undefined ? null : above - 1
    const group = entries
      .filter(({ before, after }) => {
        const gain = after - before
        return gain >= min && (max === null || gain <= max)
      })
      .sort((a, b) => b.after - a.after || a.player.login.localeCompare(b.player.login))
    return group.length > 0 ? [{ min, max, entries: group }] : []
  })
}
