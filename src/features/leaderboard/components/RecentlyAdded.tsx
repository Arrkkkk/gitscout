import type { RecentEntry } from "@/types/player.types"

import { number } from "@/helpers/player-text"

import { MiniPlayerCard } from "@/components/shared/player/MiniPlayerCard"
import { formatRelative } from "@/features/leaderboard/helpers/relative-time"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type RecentlyAddedProps = {
  /** Newest first; the server sends as many as the wide grid fits in one row. */
  entries: RecentEntry[]
  lastWeekCount: number
  /** The moment relative times are computed from; it comes with the data so server and browser render the same text. */
  generatedAt: string
}

/** Recently added cards on the home page and how fresh the site is. */
export function RecentlyAdded({ entries, lastWeekCount, generatedAt }: RecentlyAddedProps) {
  const locale = getLocale()
  if (entries.length === 0) return null

  const timeAgo = (addedAt: string) => formatRelative(addedAt, generatedAt, locale) ?? m.just_now()

  return (
    <section className="flex flex-col gap-4" aria-labelledby="recent-heading">
      <div className="flex max-w-xl flex-col gap-1">
        <h2 id="recent-heading" className="text-xl font-semibold text-balance">
          {m.recent_title()}
        </h2>
        <p className="text-sm text-balance text-muted-foreground">
          {m.recent_last_week({ count: number(lastWeekCount) })}
        </p>
      </div>
      {/* On narrow screens the strip scrolls on its own; on wide screens all eight cards fit one row. */}
      <ul className="relative -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-8 lg:overflow-visible lg:px-0 lg:pb-0">
        {entries.map(({ player, addedAt }) => (
          <li
            key={player.login}
            className="flex w-28 shrink-0 snap-start flex-col gap-1.5 lg:w-auto"
          >
            <MiniPlayerCard player={player} />
            <span className="text-center text-xs text-muted-foreground">{timeAgo(addedAt)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
