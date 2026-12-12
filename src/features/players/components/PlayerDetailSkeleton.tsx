import type { ReactNode } from "react"

import { cn } from "cn"

import { PageSkeleton } from "@/components/shared/PageSkeleton"
import { Skeleton } from "@/components/ui/skeleton"
import * as m from "@/paraglide/messages.js"

/** Section box: same frame and padding as the real page's `surface` cards. */
function Block({ className, children }: { className?: string; children?: ReactNode }) {
  return <div className={cn("surface flex flex-col gap-4 p-4", className)}>{children}</div>
}

/** A label with a thin bar under it: how role shares and comparison rows look. */
function BarRow() {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-8" />
      </div>
      <Skeleton className="h-1.5 w-full rounded-full" />
    </div>
  )
}

/**
 * Shown while the player page loads. Same layout as `PlayerDetail`: card, rank and actions on the left;
 * radar, repos, scout report, badges and role on the right. So the page does not shift when content arrives.
 */
export function PlayerDetailSkeleton() {
  return (
    <PageSkeleton
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 overflow-x-clip px-4 pt-2 pb-20 outline-none sm:px-6"
      label={m.player_loading()}
    >
      <div aria-hidden className="flex flex-col gap-6">
        <Skeleton className="h-7 w-40" />

        <div className="grid gap-6 md:grid-cols-[20rem_1fr] md:items-start">
          <aside className="flex flex-col items-center gap-4">
            <Skeleton className="h-120 w-80 max-w-full rounded-[28px]" />
            <Skeleton className="h-16 w-full max-w-80 rounded-xl" />
            <div className="flex flex-wrap justify-center gap-2">
              <Skeleton className="h-8 w-28" />
              <Skeleton className="h-8 w-24" />
            </div>
            <Skeleton className="h-9 w-full max-w-80" />
            <div className="flex flex-col items-center gap-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3 w-32" />
            </div>
          </aside>

          <div className="flex min-w-0 flex-col gap-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Block className="items-center justify-center">
                <Skeleton className="aspect-square w-full max-w-[220px] rounded-full" />
              </Block>
              <Block className="gap-0 p-0">
                <Skeleton className="m-4 mb-2 h-4 w-32" />
                <div className="flex flex-1 flex-col divide-y border-t">
                  {[0, 1, 2].map((item) => (
                    <div key={item} className="flex flex-col justify-center gap-2 px-4 py-3">
                      <Skeleton className="h-4 w-2/3" />
                      <Skeleton className="h-3 w-1/3" />
                    </div>
                  ))}
                </div>
              </Block>
            </div>

            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-6 w-36" />
                <Skeleton className="h-6 w-28 rounded-full" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
                {[0, 1, 2, 3].map((item) => (
                  <Block key={item} className="gap-3">
                    <div className="flex items-center gap-2">
                      <Skeleton className="size-7" />
                      <Skeleton className="h-4 w-24" />
                    </div>
                    <Skeleton className="h-7 w-28" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                  </Block>
                ))}
              </div>
              <Block className="gap-3">
                <Skeleton className="h-4 w-24" />
                <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
                  {[0, 1].map((item) => (
                    <div key={item} className="flex flex-col gap-2">
                      <Skeleton className="h-3 w-20" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-4/5" />
                    </div>
                  ))}
                </div>
              </Block>
            </div>

            <div className="flex flex-col gap-4">
              <Skeleton className="h-6 w-24" />
              <div className="grid gap-3 sm:grid-cols-2">
                {[0, 1, 2, 3].map((item) => (
                  <div key={item} className="surface flex items-start gap-3 p-3">
                    <Skeleton className="size-9 shrink-0" />
                    <div className="flex flex-1 flex-col gap-2">
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="h-3 w-full" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Block>
              <div className="flex items-baseline justify-between gap-2">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-24" />
              </div>
              <div className="flex flex-wrap gap-x-8 gap-y-3">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="flex-1 basis-40">
                    <BarRow />
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 border-t pt-4">
                {[0, 1, 2, 3].map((item) => (
                  <Skeleton key={item} className="h-7 w-24" />
                ))}
              </div>
            </Block>
          </div>
        </div>
      </div>
    </PageSkeleton>
  )
}
