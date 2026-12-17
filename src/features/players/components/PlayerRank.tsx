import type { ReactNode } from "react"

import { Link } from "@tanstack/react-router"
import { cn } from "cn"

import type { PlayerRanking, ScoredPlayer } from "@/types/player.types"
import { COUNTRY_FLAG_URLS, FLAG_CLASS } from "@/constants/country-flag.constants"
import type { CtaPlacement } from "@/schemas/analytics.schema"
import { POSITION_SLUGS } from "@/schemas/leaderboard-search.schema"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"
import { countryName } from "@/helpers/player-country"

import { FlagImage } from "@/components/shared/FlagImage"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type PlayerRankProps = {
  ranking: PlayerRanking
  position: ScoredPlayer["position"]
}

/**
 * Overall, position and country rank side by side under the card, each opening the leaderboard it counts in.
 * The label sits above the number, so three fit in the card's width.
 */
export function PlayerRank({ ranking, position }: PlayerRankProps) {
  const format = new Intl.NumberFormat(getLocale())
  const { inCountry } = ranking
  const country = inCountry ? countryName(inCountry.country) : null

  return (
    <div
      className={cn(
        "surface grid w-full max-w-80 divide-x",
        inCountry ? "grid-cols-3" : "grid-cols-2"
      )}
    >
      <p className="sr-only">
        {m.ranking({
          overall: ranking.overall,
          total: ranking.total,
          position,
          inPosition: ranking.inPosition,
          positionTotal: ranking.positionTotal
        })}
        {inCountry && country
          ? ` · ${m.rank_in_country({ country, rank: inCountry.rank, total: inCountry.total })}`
          : null}
      </p>
      <RankCell
        label={m.rank_overall()}
        rank={format.format(ranking.overall)}
        total={format.format(ranking.total)}
        linkLabel={m.rank_open_overall()}
        placement="profile_rank_overall"
      />
      <RankCell
        label={<span lang="en">{position}</span>}
        rank={format.format(ranking.inPosition)}
        total={format.format(ranking.positionTotal)}
        linkLabel={m.rank_open_position({ position })}
        placement="profile_rank_position"
        search={{ pos: POSITION_SLUGS[position] }}
      />
      {inCountry && country ? (
        <RankCell
          label={
            <>
              {/* The flag names the country, so the label stays short enough for any country's name. */}
              <FlagImage src={COUNTRY_FLAG_URLS[inCountry.country]} className={FLAG_CLASS} />
              {m.rank_country()}
            </>
          }
          rank={format.format(inCountry.rank)}
          total={format.format(inCountry.total)}
          linkLabel={m.country_leaderboard({ country })}
          placement="profile_rank_country"
          search={{ country: inCountry.country.toLowerCase() }}
        />
      ) : null}
    </div>
  )
}

type RankCellProps = {
  label: ReactNode
  rank: string
  total: string
  /** Accessible name of the link; the numbers are already read out by the summary above. */
  linkLabel: string
  /** The leaderboard's filter for this rank; none opens the full table. */
  search?: { pos?: string; country?: string }
  /** Which of the three cells was opened, counted apart. */
  placement: CtaPlacement
}

/** Each cell opens the leaderboard it counts in: the full table, or the one filtered to the position or country. */
function RankCell({ label, rank, total, linkLabel, search, placement }: RankCellProps) {
  return (
    <Link
      to="/{-$lang}/leaderboard"
      params={{ lang: getLangParam() }}
      search={search ?? {}}
      onClick={() => trackEvent({ name: "cta_clicked", placement })}
      aria-label={linkLabel}
      className="flex min-w-0 flex-col items-center gap-1 px-1.5 py-2 transition-colors outline-none first:rounded-s-xl last:rounded-e-xl hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <span className="flex max-w-full min-w-0 items-center gap-1 text-[0.625rem] leading-none tracking-wider whitespace-nowrap text-muted-foreground uppercase">
        {label}
      </span>
      <span className="font-mono text-base leading-none font-semibold whitespace-nowrap tabular-nums">
        #{rank}
      </span>
      <span className="text-[0.6875rem] leading-none whitespace-nowrap text-muted-foreground tabular-nums">
        {m.rank_out_of({ total })}
      </span>
    </Link>
  )
}
