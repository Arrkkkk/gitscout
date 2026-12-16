import { Link } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"

import type { RankedPlayer } from "@/types/player.types"
import type { ExtraColumn, HideableColumn } from "@/schemas/leaderboard-search.schema"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"
import { number } from "@/helpers/player-text"

import { RarityLegend } from "@/components/shared/player/RarityLegend"
import { buttonVariants } from "@/components/ui/button"
import { EmptyLeaderboard } from "@/features/leaderboard/components/EmptyLeaderboard"
import { LeaderboardTable } from "@/features/leaderboard/components/LeaderboardTable"
import { TopViewSwitch } from "@/features/leaderboard/components/TopViewSwitch"
import type { TopView } from "@/features/leaderboard/components/TopViewSwitch"
import * as m from "@/paraglide/messages.js"

/** Rows in the top list; must match the server's home top limit. */
const HOME_LIMIT = 10

const HOME_EXTRA_COLUMNS: readonly ExtraColumn[] = ["trend"]
/** The home page's top ten doesn't load the rank change. */
const HOME_HIDDEN_COLUMNS: readonly HideableColumn[] = ["change"]

type HomeTopListProps = {
  players: RankedPlayer[]
  view: TopView
  canSwitch: boolean
  /** Players in the shown view's pool, for the "full table" link. */
  poolSize: number
  /** Every rated player; zero means the leaderboard is still empty. */
  worldTotal: number
}

/** The home page's top ten, with the world/Türkiye switch and a link to the full leaderboard. */
export function HomeTopList({ players, view, canSwitch, poolSize, worldTotal }: HomeTopListProps) {
  return (
    <section className="flex flex-col gap-4" aria-labelledby="leaderboard-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h2 id="leaderboard-heading" className="text-xl font-semibold text-balance">
            {m.home_top({ count: HOME_LIMIT })}
          </h2>
          {canSwitch ? <TopViewSwitch view={view} label={m.home_top_switch_label()} /> : null}
        </div>
        {poolSize > HOME_LIMIT ? (
          <Link
            to="/{-$lang}/leaderboard"
            params={{ lang: getLangParam() }}
            search={view === "tr" ? { country: "tr" } : {}}
            onClick={() => trackEvent({ name: "cta_clicked", placement: "home_leaderboard" })}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            {view === "tr"
              ? m.home_full_table_tr({ count: number(poolSize) })
              : m.home_full_table({ count: number(poolSize) })}
            <ArrowRight aria-hidden />
          </Link>
        ) : null}
      </div>

      {worldTotal === 0 ? (
        <EmptyLeaderboard />
      ) : (
        <>
          <LeaderboardTable
            players={players}
            extraColumns={HOME_EXTRA_COLUMNS}
            hiddenColumns={HOME_HIDDEN_COLUMNS}
          />
          <RarityLegend className="justify-center" />
        </>
      )}
    </section>
  )
}
