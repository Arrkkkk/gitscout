import { SNAPSHOT_CATCH_UP, SNAPSHOT_SCHEDULE } from "@/constants/scoring.constants"

import { catchUpStart } from "@/helpers/season/snapshot-decision"

import { countStaleBefore, getLatestSnapshot } from "@/server/player-write-store.server"

/**
 * Cards still waiting for the refresh before the monthly snapshot; 0 outside that refresh. The year-end cards
 * and the season freeze wait for it too, so the year closes on cards refreshed on its last day. The wait ends
 * with the refresh's own window, so a card that keeps failing can't hold either back.
 */
export async function pendingCatchUp(now: Date): Promise<number> {
  const start = catchUpStart(now, await getLatestSnapshot(), SNAPSHOT_SCHEDULE, SNAPSHOT_CATCH_UP)
  return start ? countStaleBefore(start) : 0
}
