import { Crown, Plus, Trophy } from "lucide-react"
import { cn } from "cn"

import { FRIEND_LEAGUE_PUBLIC_MIN } from "@/constants/league.constants"

import { useLeague } from "@/hooks/use-league"
import { useViewer } from "@/hooks/use-viewer"

import { PageHeader } from "@/components/shared/PageHeader"
import { PlayerCardMedium } from "@/components/shared/player/PlayerCardMedium"
import { LeagueExitButton } from "@/features/leagues/components/LeagueExitButton"
import { LeagueInviteButton } from "@/features/leagues/components/LeagueInviteButton"
import { LeagueJoinBox } from "@/features/leagues/components/LeagueJoinBox"
import { LeagueRow } from "@/features/leagues/components/LeagueRow"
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

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      {/* Beside the leader on wide screens; first thing on narrow ones, where that column doesn't show. */}
      {showJoin ? (
        <div className={leader ? "md:hidden" : undefined}>
          <LeagueJoinBox league={league} />
        </div>
      ) : null}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader eyebrow={`${m.league_title()} · ${month}`} title={league.name}>
          <p className="text-sm text-muted-foreground">
            {m.league_meta({ members: league.members.length, days: league.daysLeft })}
          </p>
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
            ? "grid gap-5 md:grid-cols-[1fr_18rem] md:items-start lg:grid-cols-[1fr_20rem]"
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
        </div>
        {leader ? (
          <aside className="flex flex-col items-center gap-4 max-md:hidden">
            <figure className="flex flex-col items-center gap-2">
              <figcaption className={`${COLUMN_LABEL} inline-flex items-center gap-1.5`}>
                <Crown aria-hidden className="size-4 text-github-star" />
                {m.league_leader()}
              </figcaption>
              <div className="w-55">
                <PlayerCardMedium player={leader.player} />
              </div>
            </figure>
            {showJoin ? <LeagueJoinBox league={league} className="p-5" /> : null}
            {isMember ? (
              <div className="surface flex w-full flex-col gap-3 p-4">
                <p className="text-xs text-balance text-muted-foreground">
                  {m.league_invite_hint({ name: league.name })}
                </p>
                <LeagueInviteButton code={league.code} name={league.name} className="w-full" />
              </div>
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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-balance text-muted-foreground">{m.league_rules()}</p>
        {isMember ? (
          <LeagueExitButton
            code={league.code}
            isOwner={league.ownerLogin === viewer?.login}
            successor={league.successor}
          />
        ) : null}
      </div>
    </main>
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
