import { ArrowDown, ArrowUp, Eye } from "lucide-react"
import { cn } from "cn"

import { number } from "@/helpers/player-text"

import { Skeleton } from "@/components/ui/skeleton"
import { topPercent } from "@/features/profile/helpers/top-percent"
import { useOwnerProgress } from "@/features/profile/hooks/use-owner-progress"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type OwnerProgressProps = {
  rank: number
  total: number
}

/**
 * Under the owner's own card: how their standing moved since the last monthly measurement, and how often
 * the profile was opened. Visitors never see it, and the server answers only for the session's own account.
 */
export function OwnerProgress({ rank, total }: OwnerProgressProps) {
  const { data, isPending, isError } = useOwnerProgress(true)
  if (isPending) return <Skeleton className="h-36 w-full max-w-80 rounded-xl" />
  // Side information: when it can't be read the card stays out of the way.
  if (isError || !data) return null

  const since = data.since
    ? new Intl.DateTimeFormat(getLocale(), { day: "numeric", month: "long" }).format(
        new Date(data.since)
      )
    : null

  return (
    <section
      aria-labelledby="owner-progress-heading"
      className="surface flex w-full max-w-80 flex-col gap-3 px-4 py-3 text-sm"
    >
      <h2 id="owner-progress-heading" className="text-xs font-medium text-muted-foreground">
        {since ? m.owner_progress_title({ date: since }) : m.owner_progress_private()}
      </h2>
      {/* The rating's own change already shows in the badge above, so this compares the standing. */}
      {since && data.topBefore !== null ? (
        <dl className="flex flex-col gap-2">
          {/* A smaller share is better, so the change is counted the other way round. */}
          <Row
            label={m.owner_progress_rank()}
            before={data.topBefore}
            now={topPercent(rank, total)}
            format={(pct) => m.owner_progress_top({ pct })}
            lowerIsBetter
          />
        </dl>
      ) : (
        <p className="text-xs text-balance text-muted-foreground">{m.owner_progress_none()}</p>
      )}
      <div className="flex items-center justify-between gap-3 border-t pt-3">
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <Eye aria-hidden className="size-4" />
          {m.owner_progress_views()}
        </span>
        <span className="text-end">
          <span className="font-mono font-semibold tabular-nums">{number(data.views)}</span>{" "}
          <span className="text-xs text-muted-foreground">{m.owner_progress_views_hint()}</span>
        </span>
      </div>
      {since ? <p className="text-xs text-muted-foreground">{m.owner_progress_private()}</p> : null}
    </section>
  )
}

type RowProps = {
  label: string
  before: number
  now: number
  format: (value: number) => string
  lowerIsBetter?: boolean
}

function Row({ label, before, now, format, lowerIsBetter = false }: RowProps) {
  const gain = lowerIsBetter ? before - now : now - before
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="flex items-baseline gap-2 font-mono tabular-nums">
        <span className="text-xs text-muted-foreground">
          {format(before)} → <span className="text-foreground">{format(now)}</span>
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-0.5 text-xs font-semibold",
            gain > 0 && "text-emerald-700 dark:text-emerald-400",
            gain < 0 && "text-destructive",
            gain === 0 && "font-normal text-muted-foreground"
          )}
        >
          {gain > 0 ? <ArrowUp aria-hidden className="size-3" /> : null}
          {gain < 0 ? <ArrowDown aria-hidden className="size-3" /> : null}
          {gain === 0 ? m.owner_progress_same() : number(Math.abs(gain))}
        </span>
      </dd>
    </div>
  )
}
