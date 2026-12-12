import type { ListPlayer, WeeklyRisers } from "@/types/player.types"
import { SNAPSHOT_SCHEDULE } from "@/constants/scoring.constants"

import { nextSnapshotSlot } from "@/helpers/season/snapshot-decision"

type Rises = {
  rises: { login: string; before: number; after: number }[]
  takenAt: string | null
  previousAt: string | null
}

/**
 * The stored rises joined with the list, so each one carries its card. A card that left the list since the
 * snapshot is dropped; `limit` keeps only the biggest gains.
 */
export function weeklyRisers(
  { rises, takenAt, previousAt }: Rises,
  players: readonly ListPlayer[],
  limit?: number
): WeeklyRisers {
  const byLogin = new Map(players.map((player) => [player.login.toLowerCase(), player]))
  const entries = rises.flatMap(({ login, before, after }) => {
    const player = byLogin.get(login.toLowerCase())
    return player ? [{ player, before, after }] : []
  })
  return {
    entries: limit === undefined ? entries : entries.slice(0, limit),
    total: entries.length,
    takenAt,
    previousAt,
    nextAt: takenAt ? nextSnapshotSlot(new Date(takenAt), SNAPSHOT_SCHEDULE).toISOString() : null
  }
}
