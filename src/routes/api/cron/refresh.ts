import { createFileRoute } from "@tanstack/react-router"

import { purgePlayerPages } from "@/lib/cdn-cache"

import { getLatestSnapshot } from "@/features/scout/api/player-write-store"
import { isAuthorizedCron, refreshStalePlayers } from "@/features/scout/api/refresh-players.api"
import { rescoreOutdatedPlayers } from "@/features/scout/api/rescore-players.api"
import { freezeClosedSeasons } from "@/features/scout/api/season-freeze.api"
import { snapshotPlayers } from "@/features/scout/api/snapshot-players.api"
import { captureYearEndCards } from "@/features/scout/api/year-end-cards.api"
import { CRON_SCHEDULES } from "@/features/scout/constants/cron.constants"
import {
  REFRESH,
  SNAPSHOT_CATCH_UP,
  SNAPSHOT_SCHEDULE
} from "@/features/scout/constants/scoring.constants"
import { SEASON_YEAR } from "@/features/scout/helpers/season"
import { catchUpStart } from "@/features/scout/helpers/snapshot-decision"

/** Before the monthly snapshot every card not refreshed since the window opened is due; otherwise the default. */
async function staleBefore(): Promise<Date | undefined> {
  try {
    const start = catchUpStart(
      new Date(),
      await getLatestSnapshot(),
      SNAPSHOT_SCHEDULE,
      SNAPSHOT_CATCH_UP
    )
    return start ?? undefined
  } catch (error) {
    // The usual seven-day rule still runs; only the early refresh before the snapshot is skipped.
    console.error(
      "[refresh] snapshot time unreadable",
      error instanceof Error ? error.message : error
    )
    return undefined
  }
}

/**
 * Vercel Cron calls this every two minutes on the 1st and for an hour each morning (`CRON_SCHEDULES`). Every run takes every step; each one decides for itself whether it is due and costs a
 * read or two when it is not. On the 1st the refresh renews every card first, and the snapshot, the year-end
 * cards and the season freeze wait for it, so they follow in that order in the runs after it ends.
 */
export const Route = createFileRoute("/api/cron/refresh")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!isAuthorizedCron(request.headers.get("authorization"))) {
          return new Response("Unauthorized", { status: 401 })
        }
        // On the 1st the monthly schedule does the work; the morning one would run beside it.
        if (
          request.headers.get("x-vercel-cron-schedule") === CRON_SCHEDULES.daily &&
          new Date().getUTCDate() === 1
        ) {
          return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } })
        }
        // Rescoring comes first: the snapshot waits until every card carries the current formula.
        const startedAt = Date.now()
        const rescore = await rescoreOutdatedPlayers()
        // Saving the history is quick; it is written first so it does not use up the refresh's time budget.
        const snapshot = await snapshotPlayers()
        // The year's cards are kept before the season freeze, which reads them.
        const yearEnd = await captureYearEndCards()
        // Freezing the closed season decides itself when to run: only in January, after the year's refresh.
        const seasons = await freezeClosedSeasons(SEASON_YEAR)
        // The steps above spend part of the refresh's budget, so the whole run stays as long as before.
        const refresh = await refreshStalePlayers(
          Date.now,
          REFRESH.timeBudgetMs - (Date.now() - startedAt),
          REFRESH.concurrency,
          await staleBefore()
        )
        // Pages kept until their card changes: a refreshed card or a frozen season brings them back once.
        await purgePlayerPages([...refresh.refreshed, ...seasons.frozen], "refresh")
        // A failed database step answers 500 so it shows in Vercel's cron log; the refresh above still ran.
        const failed = [rescore, snapshot, yearEnd].some((step) => step.status === "failed")
        return Response.json(
          { ...refresh, rescore, snapshot, yearEnd, seasons },
          {
            status: failed ? 500 : 200,
            headers: { "Cache-Control": "no-store" }
          }
        )
      }
    }
  }
})
