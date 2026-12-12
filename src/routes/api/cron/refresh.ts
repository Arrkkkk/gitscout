import { createFileRoute } from "@tanstack/react-router"

import { REFRESH, SNAPSHOT_CATCH_UP, SNAPSHOT_SCHEDULE } from "@/constants/scoring.constants"

import { SEASON_YEAR } from "@/helpers/season/season"
import { catchUpStart } from "@/helpers/season/snapshot-decision"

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

/** Runs that start in the hour's first minutes also do the hourly database steps; the cron runs every two. */
const HOURLY_WINDOW_MINUTES = 2

/** Before the weekly snapshot every card not refreshed since the window opened is due; otherwise the default. */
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
 * Vercel Cron calls this every two minutes so stale cards refresh as fast as the GitHub reserve allows. The
 * database steps (rescoring, the weekly snapshot, year-end cards, closed seasons) run only in the first run of
 * each hour, as before, so database traffic does not grow with the refresh rate. The one exception is the
 * first day after a season closes, when every run freezes seasons.
 */
export const Route = createFileRoute("/api/cron/refresh")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!isAuthorizedCron(request.headers.get("authorization"))) {
          return new Response("Unauthorized", { status: 401 })
        }
        // Rescoring comes first: the snapshot waits until every card carries the current formula.
        const startedAt = Date.now()
        const hourly = new Date(startedAt).getUTCMinutes() < HOURLY_WINDOW_MINUTES
        const rescore = hourly ? await rescoreOutdatedPlayers() : null
        // Saving the history is quick; it is written first so it does not use up the refresh's time budget.
        const snapshot = hourly ? await snapshotPlayers() : null
        // The year's cards are kept before the refresh can change any of them.
        const yearEnd = hourly ? await captureYearEndCards() : null
        // Freezing the closed season comes before the refresh. It decides itself when to run: every run on
        // the first day after the season closes, hourly runs for the rest of January, never otherwise.
        const seasons = await freezeClosedSeasons(SEASON_YEAR, { hourly })
        // The steps above spend part of the refresh's budget, so the whole run stays as long as before.
        const refresh = await refreshStalePlayers(
          Date.now,
          REFRESH.timeBudgetMs - (Date.now() - startedAt),
          REFRESH.concurrency,
          await staleBefore()
        )
        // Pages kept until their card changes: a refreshed card or a frozen season brings them back once.
        await purgePlayerPages([...refresh.refreshed, ...seasons.frozen], "refresh")
        // A failed hourly step answers 500 so it shows in Vercel's cron log; the refresh above still ran.
        const failed = [rescore, snapshot, yearEnd].some((step) => step?.status === "failed")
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
