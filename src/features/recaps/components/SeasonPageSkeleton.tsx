import { PageSkeleton } from "@/components/shared/PageSkeleton"
import { Skeleton } from "@/components/ui/skeleton"
import * as m from "@/paraglide/messages.js"

/** As many bars as a typical story has screens; the real count only shows once the report is in. */
const PROGRESS_BARS = 9

/**
 * Shown while a recap loads after a move within the site, and drawn by the server until the story can run in
 * the browser. The page is only its story, so this is drawn like the story's first screen (the full-screen
 * frame, its progress bars and the opening title) and the story takes its place without a jump.
 */
export function SeasonPageSkeleton() {
  return (
    <PageSkeleton
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col outline-none"
      label={m.player_loading()}
    >
      <div
        aria-hidden
        className="fixed inset-0 z-[60] flex items-center justify-center bg-black sm:gap-6"
      >
        <div className="season-story-live relative flex h-dvh w-full flex-col overflow-clip bg-neutral-950 sm:aspect-9/16 sm:h-[min(100dvh-2rem,56rem)] sm:w-auto sm:rounded-3xl">
          <div className="flex flex-col gap-3 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
            <div className="flex gap-1">
              {Array.from({ length: PROGRESS_BARS }, (_, index) => (
                <span key={index} className="h-[3px] flex-1 rounded-full bg-white/15" />
              ))}
            </div>
            <div className="flex h-10 items-center justify-between gap-2">
              <Skeleton className="h-3 w-40 bg-white/10" />
              <Skeleton className="size-6 rounded-full bg-white/10" />
            </div>
          </div>

          <div className="flex flex-1 flex-col gap-3 px-6 pt-6 sm:px-10">
            <Skeleton className="h-3 w-24 bg-white/10" />
            <Skeleton className="h-10 w-4/5 bg-white/10" />
            <Skeleton className="h-10 w-3/5 bg-white/10" />
            <Skeleton className="mt-2 h-3 w-2/3 bg-white/10" />
          </div>

          <div className="flex items-center gap-3 px-6 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-10">
            <Skeleton className="size-10 rounded-full bg-white/10" />
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-3 w-28 bg-white/10" />
              <Skeleton className="h-2.5 w-20 bg-white/10" />
            </div>
          </div>
        </div>
      </div>
    </PageSkeleton>
  )
}
