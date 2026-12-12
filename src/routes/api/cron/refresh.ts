import { createFileRoute } from "@tanstack/react-router"

import { REFRESH, SNAPSHOT_CATCH_UP, SNAPSHOT_SCHEDULE } from "@/constants/scoring.constants"

import { SEASON_YEAR } from "@/helpers/season/season"
import { catchUpStart } from "@/helpers/season/snapshot-decision"

import { CRON_SCHEDULES } from "@/features/jobs/constants/cron.constants"
import {
  isAuthorizedCron,
  refreshStalePlayers
} from "@/features/jobs/server/refresh-players.server"
import { rescoreOutdatedPlayers } from "@/features/jobs/server/rescore-players.server"
import { snapshotPlayers } from "@/features/jobs/server/snapshot-players.server"
import { captureYearEndCards } from "@/features/jobs/server/year-end-cards.server"
import { purgePlayerPages } from "@/server/cdn-cache.server"
import { getLatestSnapshot } from "@/server/player-write-store.server"
import { freezeClosedSeasons } from "@/server/season-freeze.server"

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
