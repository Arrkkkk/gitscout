import { LeaderboardTableSkeleton } from "@/components/shared/leaderboard/LeaderboardTableSkeleton"
import { PageSkeleton } from "@/components/shared/PageSkeleton"
import { Skeleton } from "@/components/ui/skeleton"

/**
 * Shown while the leaderboard page loads. Layout matches `LeaderboardPage`: title and summary, search and
 * filters, rarity chips and player count, the table below.
 */
export function LeaderboardSkeleton() {
  return (
    <PageSkeleton className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 pt-6 pb-20 outline-none sm:px-6">
      <div aria-hidden className="flex flex-col gap-3">
        <Skeleton className="h-9 w-48 sm:h-10" />
        <div className="flex max-w-prose flex-col gap-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      </div>

      <div aria-hidden className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Skeleton className="h-8 w-full sm:w-64" />
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-8 w-24" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex flex-wrap gap-2">
            {[0, 1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-7 w-20 rounded-full" />
            ))}
          </div>
          <Skeleton className="h-4 w-28" />
        </div>
      </div>

      <div aria-hidden>
        <LeaderboardTableSkeleton rows={12} />
      </div>
    </PageSkeleton>
  )
}
