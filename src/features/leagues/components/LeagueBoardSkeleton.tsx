import { PageSkeleton } from "@/components/shared/PageSkeleton"
import { Skeleton } from "@/components/ui/skeleton"

const ROWS = 3
const CARDS = 9

/**
 * The league pages while they load: a title, a line under it, a few ranked rows and the grid of cards. A
 * company's page has no ranked rows, only its people as cards.
 */
export function LeagueBoardSkeleton({ ranked = true }: { ranked?: boolean }) {
  return (
    <PageSkeleton className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 pt-6 pb-20 outline-none sm:px-6">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-5 w-full max-w-xl" />
      </div>
      {ranked ? (
        <div className="surface flex flex-col divide-y overflow-hidden">
          {Array.from({ length: ROWS }, (_, index) => (
            <div key={index} className="flex items-center gap-3 px-4 py-3">
              <Skeleton className="h-4 w-5" />
              <Skeleton className="size-8 rounded-full" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="h-4 w-10" />
            </div>
          ))}
        </div>
      ) : null}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: CARDS }, (_, index) => (
          <div key={index} className="surface flex items-center gap-3 px-3 py-3">
            <Skeleton className="size-8 rounded-full" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-3.5 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </PageSkeleton>
  )
}
