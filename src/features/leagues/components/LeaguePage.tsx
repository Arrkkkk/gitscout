import { Crown, Plus, Trophy } from "lucide-react"
import { cn } from "cn"

import type { LeagueMember } from "@/types/league.types"
import { FRIEND_LEAGUE_PUBLIC_MIN } from "@/constants/league.constants"

import { recentPoints } from "@/helpers/league-month"

import { useLeague } from "@/hooks/use-league"
import { useViewer } from "@/hooks/use-viewer"

import { PageHeader } from "@/components/shared/PageHeader"
import { PlayerCardMedium } from "@/components/shared/player/PlayerCardMedium"
import { LeagueExitButton } from "@/features/leagues/components/LeagueExitButton"
import { LeagueInviteButton } from "@/features/leagues/components/LeagueInviteButton"
import { LeagueJoinBox } from "@/features/leagues/components/LeagueJoinBox"
import { LeagueRow } from "@/features/leagues/components/LeagueRow"
import {
  activeDays,
  currentStreak,
  gapAbove,
  raceSummary,
  shortNames
} from "@/features/leagues/helpers/league-stats"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/** A lonely league shows this many rows, the empty ones inviting people in. */
const MIN_ROWS = 3

const COLUMN_LABEL = "h-5 text-sm leading-5 font-medium"

const monthLabel = (month: string) =>
  new Intl.DateTimeFormat(getLocale(), {
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(`${month}T00:00:00Z`))

/**
 * One league: everyone with the link sees the table; people outside it get the invite first. Who is
 * looking is known only in the browser, so the server's page is the same for everybody.
 */
export function LeaguePage({ code }: { code: string }) {
  const { data: league } = useLeague(code)
  const { data: viewer, isPending } = useViewer()
  const isMember = league.members.some((member) => member.login === viewer?.login)
  const showJoin = !isPending && !isMember
  const max = Math.max(0, ...league.members.map((member) => member.points ?? 0))
  const leader = league.members.length > 1 && max > 0 ? league.members[0] : undefined
  const emptyRows = Math.max(0, MIN_ROWS - league.members.length)
  const month = monthLabel(league.month)
  const monthLength = daysInMonth(league.month)
  const hasDays = league.members.some((member) => member.days)
  const race = shortNames(
    league.members.map(({ login, player, points }) => ({ login, name: player.name, points }))
  )
  const summary = raceSummary(race)
  const behind = isMember && viewer ? gapAbove(race, viewer.login) : null

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      {/* The invitation comes first for anyone outside the league. */}
      {showJoin ? <LeagueJoinBox league={league} /> : null}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader eyebrow={`${m.league_title()} · ${month}`} title={league.name}>
          <p className="text-sm text-muted-foreground">
            {m.league_meta({ members: league.members.length, days: league.daysLeft })}
          </p>
          {summary ? (
            <p className="text-sm font-medium text-balance">
              {summary.kind === "tie"
                ? m.league_race_tie({
                    names: new Intl.ListFormat(getLocale(), { type: "conjunction" }).format(
                      summary.names
                    ),
                    points: summary.points
                  })
                : isMember && summary.login === viewer?.login
                  ? m.league_race_you_lead({ gap: summary.gap })
                  : m.league_race_lead({ name: summary.name, gap: summary.gap })}
              {behind ? (
                <>
                  {" "}
                  {behind.gap === 0
                    ? m.league_race_level({ place: behind.place, name: behind.name })
                    : m.league_race_behind({
                        place: behind.place,
                        name: behind.name,
                        gap: behind.gap
                      })}
                </>
              ) : null}
            </p>
          ) : null}
          {/* Members only: a new league is missing from the public ranking until it is big enough. */}
          {isMember && league.members.length < FRIEND_LEAGUE_PUBLIC_MIN ? (
            <p className="max-w-prose text-sm text-balance text-muted-foreground">
              {m.league_forming_hint({
                min: FRIEND_LEAGUE_PUBLIC_MIN,
                left: FRIEND_LEAGUE_PUBLIC_MIN - league.members.length
              })}
            </p>
          ) : null}
        </PageHeader>
        {/* Beside the leader on wide screens; up here where the leader column doesn't show. */}
        {isMember ? (
          <div className={leader ? "md:hidden" : undefined}>
            <LeagueInviteButton code={league.code} name={league.name} />
          </div>
        ) : null}
      </div>

      <div
        className={
          leader
            ? "grid gap-5 md:grid-cols-[1fr_13.75rem] md:items-start lg:gap-8"
            : "flex flex-col"
        }
      >
        {/* A label of the same height as the leader's, so the table and the card start level. */}
        <div className="flex min-w-0 flex-col gap-2">
          {leader ? (
            <p className={`${COLUMN_LABEL} max-md:hidden`}>{m.league_board_heading()}</p>
          ) : null}
          <ol className="surface flex flex-col divide-y overflow-hidden">
            {league.members.map((member) => (
              <LeagueRow
                key={member.login}
                member={member}
                max={max}
                isViewer={member.login === viewer?.login}
                monthLength={monthLength}
              />
            ))}
            {Array.from({ length: emptyRows }, (_, index) => (
              <li
                key={`empty-${index}`}
                aria-hidden
                className="flex items-center gap-3 px-3 py-2.5 opacity-60 sm:px-4"
              >
                <span className="w-5 shrink-0" />
                <span className="flex size-9 items-center justify-center rounded-full border border-dashed">
                  <Plus className="size-4 text-muted-foreground" />
                </span>
                <span className="text-sm text-muted-foreground">{m.league_empty_seat()}</span>
              </li>
            ))}
          </ol>
          {hasDays ? (
            <div className="flex flex-col gap-1 text-xs text-muted-foreground">
              <p className="text-pretty">{m.league_days_legend()}</p>
              <p className="text-pretty">{m.league_tie_rule()}</p>
            </div>
          ) : null}
        </div>
        {leader ? (
          <aside className="flex flex-col items-center gap-3">
            <figure className="flex flex-col items-center gap-2">
              <figcaption className={`${COLUMN_LABEL} inline-flex items-center gap-1.5`}>
                <Crown aria-hidden className="size-4 text-github-star" />
                {m.league_leader()}
              </figcaption>
              <div className="w-55">
                <PlayerCardMedium player={leader.player} />
              </div>
              <LeaderStats leader={leader} />
            </figure>
            {/* On narrow screens the invite already sits above the table. */}
            {isMember ? (
              <LeagueInviteButton
                code={league.code}
                name={league.name}
                short
                className="w-55 max-md:hidden"
              />
            ) : null}
          </aside>
        ) : null}
      </div>

      {league.champions.length > 0 ? (
        <p className="inline-flex items-center gap-1.5 text-sm">
          <Trophy aria-hidden className="size-4 shrink-0 text-github-star" />
          {m.league_last_champion({ name: league.champions.join(", ") })}
        </p>
      ) : null}

      {league.pastChampions.length > 0 ? <PastChampions titles={league.pastChampions} /> : null}

      <div className="flex flex-wrap items-end gap-x-6 gap-y-3 border-t pt-4">
        <p className="max-w-prose flex-1 basis-80 text-xs text-pretty text-muted-foreground">
          {m.league_rules()}
        </p>
        {isMember ? (
          <div className="ms-auto">
            <LeagueExitButton
              code={league.code}
              isOwner={league.ownerLogin === viewer?.login}
              successor={league.successor}
            />
          </div>
        ) : null}
      </div>
    </main>
  )
}

const daysInMonth = (month: string) => {
  const start = new Date(`${month}T00:00:00Z`)
  return new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate()
}

/** The leader's month in four numbers, under their card; only the points without a daily calendar. */
function LeaderStats({ leader }: { leader: LeagueMember }) {
  const { days, points } = leader
  const stats = [
    { label: m.league_stat_points(), value: String(points ?? 0) },
    ...(days
      ? [
          {
            label: m.league_stat_active(),
            value: m.league_stat_active_value({ active: activeDays(days), total: days.length })
          },
          {
            label: m.league_stat_streak(),
            value: m.league_stat_streak_value({ count: currentStreak(days) })
          },
          { label: m.league_stat_last_week(), value: `+${recentPoints(days)}` }
        ]
      : [])
  ]
  return (
    <dl className="surface grid w-55 grid-cols-2 gap-px overflow-hidden bg-border p-0">
      {stats.map((stat) => (
        <div key={stat.label} className="flex flex-col gap-0.5 bg-card px-3 py-2">
          <dt className="text-xs text-muted-foreground">{stat.label}</dt>
          <dd className="font-mono text-sm font-semibold tabular-nums">{stat.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Winners of the months before last, newest first: the months share one column, so the names line up. */
function PastChampions({ titles }: { titles: { month: string; names: string[] }[] }) {
  return (
    <section aria-labelledby="past-champions-heading" className="flex flex-col gap-2">
      <h2 id="past-champions-heading" className={cn(COLUMN_LABEL, "text-balance")}>
        {m.league_past_champions()}
      </h2>
      <ol className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-sm">
        {titles.map((title) => (
          <li key={title.month} className="col-span-2 grid grid-cols-subgrid">
            <span className="text-muted-foreground">{monthLabel(title.month)}</span>
            <span className="text-pretty">{title.names.join(", ")}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
