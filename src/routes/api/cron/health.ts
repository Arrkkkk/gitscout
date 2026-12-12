import { createFileRoute } from "@tanstack/react-router"

import { getLastRefreshAt, getLatestSnapshot } from "@/features/scout/api/player-write-store"
import { isAuthorizedCron } from "@/features/scout/api/refresh-players.api"
import { SNAPSHOT_CATCH_UP, SNAPSHOT_SCHEDULE } from "@/features/scout/constants/scoring.constants"
import { cronHealthProblems } from "@/features/scout/helpers/cron-health"

/**
 * A daily GitHub Actions job calls this; a 503 fails that job and GitHub emails the owner. Two one-row reads,
 * guarded by the cron secret so visitors and bots never reach the database through it.
 */
export const Route = createFileRoute("/api/cron/health")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!isAuthorizedCron(request.headers.get("authorization"))) {
          return new Response("Unauthorized", { status: 401 })
        }
        const [snapshot, lastRefreshAt] = await Promise.all([
          getLatestSnapshot(),
          getLastRefreshAt()
        ])
        const problems = cronHealthProblems({
          now: new Date(),
          lastSnapshotAt: snapshot?.takenAt ?? null,
          lastRefreshAt,
          schedule: SNAPSHOT_SCHEDULE,
          snapshotGraceHours: SNAPSHOT_CATCH_UP.maxWaitHours + 6,
          // The job runs each morning, and verified owners' cards are due every day.
          refreshMaxQuietHours: 26
        })
        return Response.json(
          { ok: problems.length === 0, problems, lastSnapshotAt: snapshot?.takenAt, lastRefreshAt },
          { status: problems.length === 0 ? 200 : 503, headers: { "Cache-Control": "no-store" } }
        )
      }
    }
  }
})
