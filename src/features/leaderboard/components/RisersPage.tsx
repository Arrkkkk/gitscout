import { useSuspenseQuery } from "@tanstack/react-query"
import { getRouteApi, Link, useRouterState } from "@tanstack/react-router"
import { BadgeCheck, LoaderCircle } from "lucide-react"
import { cn } from "cn"

import type { RiserWeekOption } from "@/types/player.types"

import { getLangParam } from "@/helpers/localized-url"
import { number } from "@/helpers/player-text"

import { PageHeader } from "@/components/shared/PageHeader"
import { buttonVariants } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select"
import { RiserItem } from "@/features/leaderboard/components/RiserItem"
import { groupRisers } from "@/features/leaderboard/helpers/riser-groups"
import type { RiserGroup } from "@/features/leaderboard/helpers/riser-groups"
import { periodEndDate, snapshotDate } from "@/features/leaderboard/helpers/snapshot-date"
import { risersQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"
import type { Locale } from "@/paraglide/runtime.js"

const routeApi = getRouteApi("/{-$lang}/risers")

const weekLabel = ({ previousAt, takenAt }: RiserWeekOption, locale: Locale) =>
  m.risers_week_option({
    from: snapshotDate(previousAt, locale),
    to: snapshotDate(periodEndDate(takenAt), locale)
  })

const groupTitle = ({ min, max }: RiserGroup) => {
  if (max === null) return m.risers_group_open({ min })
  return max === min ? m.risers_group_single({ min }) : m.risers_group_range({ min, max })
}

/** Every card whose rating rose in one month; the newest month anyone rose in unless another is picked. */
export function RisersPage() {
  const { week } = routeApi.useSearch()
  const navigate = routeApi.useNavigate()
  const { data } = useSuspenseQuery(risersQueryOptions(week))
  // The old month stays on screen while the picked one loads, so it fades and the picker shows it is working.
  const switching = useRouterState({ select: (state) => state.status === "pending" })
  const locale = getLocale()
  const items = data.weeks.map((option) => ({ value: option.id, label: weekLabel(option, locale) }))
  const [newest] = data.weeks
  // The verified owners' daily gains sit with the newest month only; an older month picked from the list stands alone.
  const liveSince = !newest || data.week === newest.id ? data.live.since : null
  // The picker names the shown month, even when there is only one, so the line below leaves its dates out.
  const showPicker = items.length > 0 && data.week !== null
  // The month the next snapshot closes, shown first but not selectable until it is in.
  const upcoming =
    newest && data.nextAt
      ? m.risers_week_upcoming({
          from: snapshotDate(newest.takenAt, locale),
          to: snapshotDate(periodEndDate(data.nextAt), locale)
        })
      : null

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 overflow-x-clip px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <PageHeader title={m.risers_title()} className="max-w-3xl">
        <p className="max-w-prose font-mono text-balance text-muted-foreground">
          {m.risers_lead()}
        </p>
        {/* The shown month on its own line, then the schedule balanced so it doesn't leave one word behind. */}
        <div className="flex flex-col gap-0.5 text-sm text-muted-foreground">
          {!showPicker && data.previousAt && data.takenAt ? (
            <p>
              {m.risers_period({
                from: snapshotDate(data.previousAt, locale),
                to: snapshotDate(periodEndDate(data.takenAt), locale)
              })}
            </p>
          ) : null}
          {data.nextAt ? (
            <p className="text-balance">
              {m.risers_schedule({ date: snapshotDate(data.nextAt, locale, true) })}
            </p>
          ) : null}
        </div>
        {showPicker ? (
          <div className="flex items-center gap-3">
            <Select
              items={items}
              value={data.week}
              onValueChange={(value) => {
                if (typeof value !== "string") return
                // The newest month is the page's own address, so it has no parameter.
                void navigate({
                  search: { week: value === newest?.id ? undefined : value },
                  resetScroll: false
                })
              }}
            >
              <SelectTrigger aria-label={m.risers_week_label()} className="min-w-56">
                <SelectValue />
              </SelectTrigger>
              {/* Opens below the trigger like a menu, instead of laying the chosen month over it. */}
              <SelectContent alignItemWithTrigger={false} align="start">
                {upcoming ? (
                  <SelectItem value="upcoming" disabled>
                    {upcoming}
                  </SelectItem>
                ) : null}
                {items.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {switching ? (
              <>
                <LoaderCircle
                  aria-hidden
                  className="size-4 text-muted-foreground motion-safe:animate-spin"
                />
                <span role="status" className="sr-only">
                  {m.page_loading()}
                </span>
              </>
            ) : null}
          </div>
        ) : null}
        {data.fallback ? (
          <p className="text-sm text-muted-foreground">{m.risers_fallback()}</p>
        ) : null}
      </PageHeader>

      <div
        aria-busy={switching}
        className={cn("flex flex-col gap-10 transition-opacity", switching && "opacity-50")}
      >
        {liveSince ? (
          // A side note to the monthly list, not a list of its own: the monthly list counts everyone.
          <section
            className="flex flex-col gap-4 rounded-xl border bg-muted/40 p-4"
            aria-labelledby="risers-live"
          >
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <BadgeCheck aria-hidden className="size-4 shrink-0 text-verified" />
                <h2 id="risers-live" className="text-sm font-semibold">
                  {m.risers_live_title()}
                </h2>
                {data.live.entries.length > 0 ? (
                  <span className="text-sm text-muted-foreground">
                    {m.risers_group_count({ count: number(data.live.entries.length) })}
                  </span>
                ) : null}
              </div>
              <p className="text-sm text-balance text-muted-foreground">
                {m.risers_live_lead({ date: snapshotDate(liveSince, locale) })}{" "}
                <Link
                  to="/{-$lang}/login"
                  params={{ lang: getLangParam() }}
                  className="font-medium text-foreground underline underline-offset-4"
                >
                  {m.risers_live_cta()}
                </Link>
              </p>
            </div>
            {data.live.entries.length > 0 ? (
              <ol className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7">
                {data.live.entries.map((entry) => (
                  <li key={entry.player.login} className="flex flex-col gap-1.5">
                    <RiserItem {...entry} />
                  </li>
                ))}
              </ol>
            ) : null}
          </section>
        ) : null}

        {data.entries.length === 0 ? (
          <div className="flex flex-col items-start gap-3">
            <p className="text-balance text-muted-foreground">{m.risers_empty()}</p>
            <Link
              to="/{-$lang}/leaderboard"
              params={{ lang: getLangParam() }}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              {m.risers_empty_link()}
            </Link>
          </div>
        ) : (
          groupRisers(data.entries).map((group) => (
            <section
              key={group.min}
              className="flex flex-col gap-4"
              aria-labelledby={`risers-${group.min}`}
            >
              <div className="flex items-baseline gap-3">
                <h2
                  id={`risers-${group.min}`}
                  className="font-mono text-xl font-bold text-emerald-700 dark:text-emerald-400"
                >
                  {groupTitle(group)}
                </h2>
                <span className="text-sm text-muted-foreground">
                  {m.risers_group_count({ count: number(group.entries.length) })}
                </span>
              </div>
              <ol className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7">
                {group.entries.map((entry) => (
                  <li key={entry.player.login} className="flex flex-col gap-1.5">
                    <RiserItem {...entry} />
                  </li>
                ))}
              </ol>
            </section>
          ))
        )}
      </div>
    </main>
  )
}
