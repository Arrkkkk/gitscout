import { getOutdatedLogins, rescorePlayers } from "@/features/scout/api/player-write-store"
import { RESCORE } from "@/features/scout/constants/scoring.constants"

type RescoreResult = { status: "done" | "out-of-time" | "failed"; rescored: number }

/**
 * Rescores cards left behind by a formula change, batch by batch, until none is left or the time is up.
 * An error doesn't stop the rest of the refresh job: it is logged and the next run tries again.
 */
export async function rescoreOutdatedPlayers(
  clock: () => number = Date.now
): Promise<RescoreResult> {
  const startedAt = clock()
  // A card that can't be parsed stays outdated; without this list it would fill every batch.
  const tried: string[] = []
  let rescored = 0
  try {
    while (clock() - startedAt < RESCORE.timeBudgetMs) {
      const logins = await getOutdatedLogins(RESCORE.batchSize, tried)
      if (logins.length === 0) return { status: "done", rescored }
      tried.push(...logins)
      rescored += await rescorePlayers(logins)
    }
    return { status: "out-of-time", rescored }
  } catch (error) {
    console.error("[rescore] failed", error)
    return { status: "failed", rescored }
  }
}
