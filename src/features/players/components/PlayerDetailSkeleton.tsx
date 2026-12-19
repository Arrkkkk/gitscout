import type { ReactNode } from "react"

import { cn } from "cn"

import { PageSkeleton } from "@/components/shared/PageSkeleton"
import { Skeleton } from "@/components/ui/skeleton"
import * as m from "@/paraglide/messages.js"

/** Section box: same frame and padding as the real page's `surface` cards. */
function Block({ className, children }: { className?: string; children?: ReactNode }) {
  return <div className={cn("surface flex flex-col gap-4 p-4", className)}>{children}</div>
}

/** A label and value with a thin bar under it: how AI tool and role shares look. */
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

/** A section title, with the short lead some sections put under it. */
function SectionHeading({ lead = false }: { lead?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <Skeleton className="h-7 w-40" />
      {lead ? <Skeleton className="h-4 w-72 max-w-full" /> : null}
    </div>
  )
}

/** One scouting report card: icon and title, a big number, then its detail. */
function TraitCard({ tall = false, className }: { tall?: boolean; className?: string }) {
  return (
    <div className={cn("surface flex min-w-0 flex-col gap-3 p-4 max-sm:p-3", className)}>
      <div className="flex items-center gap-2">
        <Skeleton className="size-7" />
        <Skeleton className="h-4 w-24" />
      </div>
      <Skeleton className="h-6 w-32" />
      {tall ? <Skeleton className="h-32 w-full" /> : null}
      <div className="mt-auto flex justify-between gap-3">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-4 w-10" />
      </div>
    </div>
  )
}

/**
 * Shown while the player page loads. Same layout as `PlayerDetail`: the identity row; card, rank, actions and
 * score notes on the left; recap banner, radar and repos, prompts, AI assist, scouting report, badges and role
 * on the right; similar developers and the README badge below. So the page does not shift when content arrives.
 * Sections that only some cards get (weekly rise, mentors, dream team) are left out.
 */
export function PlayerDetailSkeleton() {
  return (
    <PageSkeleton
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 overflow-x-clip px-4 pt-2 pb-20 outline-none sm:px-6"
      label={m.player_loading()}
    >
      <div aria-hidden className="flex flex-col gap-6">
        {/* Back link, then social, country and company links with the update date. */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-36 md:hidden" />
          <div className="flex w-full flex-wrap items-center justify-center gap-3 md:w-auto md:justify-end">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-4 w-36 max-md:hidden" />
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-[20rem_1fr] md:items-start">
          <aside className="flex flex-col items-center gap-4">
            <Skeleton className="h-120 w-80 max-w-full rounded-[28px]" />
            <div className="surface grid w-full max-w-80 grid-cols-3 divide-x">
              {[0, 1, 2].map((item) => (
                <div key={item} className="flex flex-col items-center gap-1 px-1.5 py-2">
                  <Skeleton className="h-2.5 w-12" />
                  <Skeleton className="h-4 w-14" />
                  <Skeleton className="h-3 w-10" />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Skeleton className="size-8" />
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-8 w-20" />
              <Skeleton className="size-8" />
            </div>
            <div className="flex flex-col items-center gap-1">
              <Skeleton className="h-4 w-52" />
              <Skeleton className="h-4 w-44" />
            </div>
          </aside>

          <div className="flex min-w-0 flex-col gap-6">
            {/* Recap banner */}
            <Block className="flex-row items-center gap-4">
              <Skeleton className="size-11 shrink-0 rounded-xl" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-48 max-w-full" />
                <Skeleton className="h-3 w-72 max-w-full" />
              </div>
              <Skeleton className="h-8 w-20 shrink-0" />
            </Block>

            {/* Radar and top repos */}
            <div className="grid gap-6 lg:grid-cols-2">
              <Block className="items-center justify-center">
                <Skeleton className="aspect-square w-full max-w-[220px] rounded-full" />
              </Block>
              <Block className="gap-0 p-0">
                <Skeleton className="m-4 mb-2 h-4 w-24" />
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

            {/* Profile prompts: the same placeholders the row shows until it knows the viewer. */}
            <div className="grid gap-3 sm:grid-cols-3 md:max-lg:grid-cols-1">
              {[0, 1, 2].map((item) => (
                <Skeleton key={item} className="h-39.5 rounded-xl" />
              ))}
            </div>

            {/* AI assist */}
            <Block>
              <div className="flex items-center justify-between gap-4">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-3 w-28" />
              </div>
              <div className="flex flex-col gap-2">
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-4 w-48" />
              </div>
              <div className="flex flex-col gap-4">
                <BarRow />
                <BarRow />
                <BarRow />
              </div>
            </Block>

            {/* Scouting report */}
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <Skeleton className="h-7 w-44" />
                <Skeleton className="h-3 w-56" />
              </div>
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <TraitCard tall className="max-sm:col-span-2 md:max-lg:col-span-2" />
                <TraitCard tall className="max-sm:col-span-2 md:max-lg:col-span-2" />
                <TraitCard />
                <TraitCard />
              </div>
              <Block className="gap-5">
                <Skeleton className="h-4 w-24" />
                <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
                  {[0, 1].map((item) => (
                    <div key={item} className="flex flex-col gap-2">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-4/5" />
                      <Skeleton className="h-4 w-full" />
                    </div>
                  ))}
                </div>
              </Block>
            </div>

            {/* Badges */}
            <div className="flex flex-col gap-4">
              <SectionHeading />
              <div className="grid grid-cols-2 gap-3">
                {[0, 1, 2, 3, 4, 5].map((item) => (
                  <div key={item} className="surface flex min-w-0 items-start gap-3 p-3">
                    <Skeleton className="size-9 shrink-0 max-sm:hidden" />
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <Skeleton className="h-4 w-28 max-w-full" />
                      <Skeleton className="h-3 w-full" />
                    </div>
                  </div>
                ))}
              </div>
              <Skeleton className="mx-auto h-8 w-36" />
            </div>

            {/* Role */}
            <Block>
              <div className="flex items-baseline justify-between gap-2">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-16" />
              </div>
              <div className="flex flex-wrap gap-x-8 gap-y-3">
                {[0, 1].map((item) => (
                  <div key={item} className="flex-1 basis-40">
                    <BarRow />
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 border-t pt-4">
                {[0, 1, 2, 3].map((item) => (
                  <Skeleton key={item} className="h-7 w-28" />
                ))}
              </div>
            </Block>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-6">
          {/* Similar developers: a sideways row on phones, four across on wide screens. */}
          <div className="flex min-w-0 flex-col gap-3">
            <SectionHeading lead />
            <div className="-mx-4 flex gap-3 overflow-hidden px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:px-0">
              {[0, 1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="surface flex w-56 shrink-0 flex-col gap-3 p-3 sm:w-72 lg:w-auto"
                >
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-10 shrink-0 rounded-full" />
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                    <Skeleton className="size-8 shrink-0" />
                  </div>
                  <div className="flex gap-2">
                    <Skeleton className="h-5 w-20" />
                    <Skeleton className="h-5 w-20" />
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-2 border-t pt-3">
                    <Skeleton className="h-8 w-20" />
                    <Skeleton className="h-6 w-10" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* README badge */}
          <Block className="sm:p-5">
            <div className="flex flex-col gap-2">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-80 max-w-full" />
            </div>
            <Skeleton className="h-8 w-80 max-w-full" />
            <Skeleton className="h-96 w-full rounded-lg" />
            <div className="grid gap-3 sm:grid-cols-2">
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
          </Block>
        </div>
      </div>
    </PageSkeleton>
  )
}
