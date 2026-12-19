import type { ReactNode } from "react"

import { Link } from "@tanstack/react-router"
import { ChevronRight, Lock, Plus, Users } from "lucide-react"
import { cn } from "cn"

import type { LeagueBoard, LeagueBoardEntry, MyLeague } from "@/types/league.types"
import { FRIEND_LEAGUE_PUBLIC_MIN, LEAGUE_ACTIVE_MIN } from "@/constants/league.constants"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"
import { number } from "@/helpers/player-text"

import { CompanyLogo } from "@/components/shared/CompanyLogo"
import { VerifiedMark } from "@/components/shared/icons/VerifiedMark"
import { leagueHue } from "@/features/leagues/helpers/league-hue"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

const ROW_CLASS = "flex items-center gap-3 px-3 py-3 sm:px-4"
const LINK_CLASS =
  "transition-colors outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset"
/** The verified column; fixed so the column heading sits over it on every row. */
const STANDING_CLASS = "flex w-12 shrink-0 justify-end sm:w-24"
const SCORE_CLASS = "w-10 shrink-0 text-end"
const FACES_CLASS = "w-14 max-sm:hidden"
/** Faces on a friend league's row: as many as the letters outsiders see. */
const FRIEND_FACES = 3
/** While the ranking is this short, the next place shows as open. */
const OPEN_PLACE_UNTIL = 3

type LeagueBoardTableProps = {
  board: LeagueBoard
  /**
   * The person's own friend leagues by their ranking key: only their rows link to the league, show its members'
   * faces and the person's place in it.
   */
  mine: ReadonlyMap<string, MyLeague>
  /** The person's own leagues not in the ranking yet, shown to them alone under it. */
  forming?: readonly MyLeague[]
  /** The row naming a new league, opened at the end of the person's leagues outside the ranking. */
  draft?: ReactNode
  /** What the person can do next under the ranking: create a league, or sign in first. */
  actions?: ReactNode
  /** Starts a new league for the person, or their sign-in first; without it the open place isn't offered. */
  onStartLeague?: () => void
}

/**
 * Leagues with a score ranked by it, then company leagues without enough verified members as an alphabetical
 * grid: they have no place to show, so a narrow list of them would only be long.
 */
export function LeagueBoardTable({
  board,
  mine,
  forming = [],
  draft,
  actions,
  onStartLeague
}: LeagueBoardTableProps) {
  const ranked = board.entries.filter((entry) => entry.rank !== null)
  const unranked = board.entries.filter((entry) => entry.rank === null)
  // Companies with someone verified are the next to enter the ranking, so they come first, out of the A–Z grid.
  // A company's size says nothing about whether its people verify, so only the verified count and the name order them.
  const collator = new Intl.Collator(getLocale())
  const closest = unranked
    .filter((entry) => entry.kind === "company" && entry.verified > 0)
    .sort((a, b) => b.verified - a.verified || collator.compare(a.name, b.name))
  const waiting = unranked.filter((entry) => !closest.includes(entry))

  return (
    <>
      <section aria-labelledby="league-board-heading" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="league-board-heading" className="text-lg font-semibold">
            {m.league_board_heading()}
          </h2>
          <p className="text-sm text-muted-foreground">
            {m.league_board_meta({ count: ranked.length, days: board.daysLeft })}
          </p>
        </div>
        {ranked.length === 0 && forming.length === 0 ? (
          <p className="surface px-4 py-6 text-sm text-muted-foreground">
            {m.league_board_empty()}
          </p>
        ) : ranked.length === 0 ? null : (
          <div className="surface overflow-hidden">
            <ColumnHeadings />
            <ol className="flex flex-col divide-y border-t">
              {ranked.map((entry) => (
                <li key={`${entry.kind}:${entry.id}`}>
                  <BoardRow entry={entry} own={ownLeague(mine, entry)} />
                </li>
              ))}
              {onStartLeague && ranked.length < OPEN_PLACE_UNTIL ? (
                <li>
                  <OpenPlaceRow place={ranked.length + 1} onClick={onStartLeague} />
                </li>
              ) : null}
            </ol>
          </div>
        )}
        {forming.length > 0 || draft ? <FormingRows leagues={forming} draft={draft} /> : null}
        {actions}
        <Legend />
      </section>

      {closest.length > 0 ? (
        <section aria-labelledby="league-closest-heading" className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h2 id="league-closest-heading" className="text-lg font-semibold text-balance">
              {m.league_board_closest_heading()}
            </h2>
            <p className="text-sm text-balance text-muted-foreground">
              {m.league_board_closest_note({ min: LEAGUE_ACTIVE_MIN })}
            </p>
          </div>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {closest.map((entry) => (
              <li key={`${entry.kind}:${entry.id}`}>
                <WaitingCard entry={entry} own={ownLeague(mine, entry)} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {waiting.length > 0 ? (
        <section aria-labelledby="league-waiting-heading" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2
              id="league-waiting-heading"
              className="flex items-center gap-2 text-lg font-semibold"
            >
              {m.league_board_waiting_heading()}
              <AutoChip />
            </h2>
            <p className="text-sm text-muted-foreground">
              {m.league_board_waiting_meta({ count: waiting.length })}
            </p>
          </div>
          <p className="max-w-2xl text-sm text-pretty text-muted-foreground">
            {m.league_board_legend_auto()}
          </p>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {waiting.map((entry) => (
              <li key={`${entry.kind}:${entry.id}`}>
                <WaitingCard entry={entry} own={ownLeague(mine, entry)} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  )
}

/**
 * The person's own leagues still below the public size, under the ranking and dashed: they see where the league
 * will stand and how many people it needs. Nobody else gets these rows.
 */
function FormingRows({ leagues, draft }: { leagues: readonly MyLeague[]; draft: ReactNode }) {
  const lang = getLangParam()
  return (
    <div className="flex flex-col gap-2">
      <p className="flex flex-wrap items-baseline gap-x-2 text-sm font-medium">
        {m.league_board_forming_heading()}
        <span className="text-xs font-normal text-muted-foreground">
          {m.league_board_forming_note()}
        </span>
      </p>
      <ul className="flex flex-col divide-y overflow-hidden rounded-xl border border-dashed">
        {leagues.map((league) => (
          <li key={league.code}>
            <Link
              to="/{-$lang}/league/$code"
              params={{ lang, code: league.code }}
              className={cn(LINK_CLASS, ROW_CLASS)}
            >
              <span className="w-6 shrink-0 text-center font-mono text-sm text-muted-foreground">
                –
              </span>
              <span
                aria-hidden
                className="flex size-8 shrink-0 items-center justify-center rounded-[22%] bg-muted ring-1 ring-border ring-inset"
              >
                <Users className="size-4 text-muted-foreground" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{league.name}</span>
                <span className="text-xs text-balance text-muted-foreground">
                  {/* Big enough but not in the ranking yet: it joins with the next refresh. */}
                  {league.members < FRIEND_LEAGUE_PUBLIC_MIN
                    ? m.my_league_forming({
                        count: league.members,
                        min: FRIEND_LEAGUE_PUBLIC_MIN,
                        left: FRIEND_LEAGUE_PUBLIC_MIN - league.members
                      })
                    : m.my_league_waiting({ count: league.members })}
                </span>
              </span>
              <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        ))}
        {draft}
      </ul>
    </div>
  )
}

/** The next place while the ranking is short: it opens the same new league row as the button above. */
function OpenPlaceRow({ place, onClick }: { place: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        LINK_CLASS,
        ROW_CLASS,
        "m-2 w-[calc(100%-1rem)] rounded-lg border border-dashed text-start text-muted-foreground"
      )}
    >
      <span className="w-6 shrink-0 text-center font-mono text-sm tabular-nums">{place}</span>
      <span
        aria-hidden
        className="flex size-8 shrink-0 items-center justify-center rounded-[22%] border border-dashed"
      >
        <Plus className="size-4" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-medium text-foreground">
          {m.league_board_open_place({ place })}
        </span>
        <span className="truncate text-xs">{m.league_board_open_place_cta()}</span>
      </span>
      <ChevronRight aria-hidden className="size-4 shrink-0" />
    </button>
  )
}

/** Visible headings over the ranked rows, so the bare numbers on the right read as the score. */
function ColumnHeadings() {
  return (
    <div
      aria-hidden
      className="flex items-center gap-3 px-3 py-2 text-[0.6875rem] font-medium tracking-wide text-muted-foreground uppercase sm:px-4"
    >
      <span className="w-6 shrink-0 text-center">#</span>
      <span className="min-w-0 flex-1 ps-11">{m.league_board_column_league()}</span>
      <span className={cn("shrink-0", FACES_CLASS)} />
      <span className={cn(STANDING_CLASS)}>{m.league_board_legend_verified_term()}</span>
      <span className={SCORE_CLASS}>{m.league_board_legend_score_term()}</span>
      <span className="size-4 shrink-0" />
    </div>
  )
}

/** Where a row leads: a company's page, one of the person's own friend leagues, or nowhere for the rest. */
function RowLink({
  entry,
  own,
  className,
  children
}: {
  entry: LeagueBoardEntry
  own: MyLeague | undefined
  className: string
  children: (end: ReactNode) => ReactNode
}) {
  const lang = getLangParam()
  const chevron = <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />

  if (entry.kind === "company") {
    return (
      <Link
        to="/{-$lang}/league/c/$slug"
        params={{ lang, slug: entry.id }}
        className={cn(LINK_CLASS, className)}
      >
        {children(chevron)}
      </Link>
    )
  }
  if (own) {
    return (
      <Link
        to="/{-$lang}/league/$code"
        params={{ lang, code: own.code }}
        className={cn(LINK_CLASS, className)}
      >
        {children(chevron)}
      </Link>
    )
  }
  // A friend league's code is its invite, so outsiders see the row without a way in.
  return (
    <div className={className}>
      {children(
        <span className="flex size-4 shrink-0 items-center justify-center">
          <Lock aria-hidden className="size-3.5 text-muted-foreground" />
          <span className="sr-only">{m.league_board_private()}</span>
        </span>
      )}
    </div>
  )
}

function LeagueMark({ entry }: { entry: LeagueBoardEntry }) {
  if (entry.kind === "company") return <CompanyLogo name={entry.name} logo={entry.logo} size={32} />
  return (
    <span
      aria-hidden
      style={{ "--league-hue": leagueHue(entry.id) }}
      className="league-tone flex size-8 shrink-0 items-center justify-center rounded-[22%]"
    >
      <Users className="size-4" />
    </span>
  )
}

/** A friend league the person is in; company leagues have no member list on the board. */
function ownLeague(mine: ReadonlyMap<string, MyLeague>, entry: LeagueBoardEntry) {
  return entry.kind === "friend" ? mine.get(entry.id) : undefined
}

function BoardRow({ entry, own }: { entry: LeagueBoardEntry; own: MyLeague | undefined }) {
  return (
    <RowLink entry={entry} own={own} className={cn(ROW_CLASS, own && "bg-muted/60")}>
      {(end) => (
        <>
          <span className="w-6 shrink-0 text-center font-mono text-sm text-muted-foreground tabular-nums">
            {entry.rank}
          </span>
          <LeagueMark entry={entry} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-medium">{entry.name}</span>
            <span className="truncate text-xs text-muted-foreground">
              {/* Only verified people join a friend league, so its size is already the verified column. */}
              {own ? (
                <OwnStanding league={own} />
              ) : entry.kind === "company" ? (
                <>
                  {m.league_board_company()} · <MemberCount entry={entry} />
                </>
              ) : (
                m.league_board_friend()
              )}
            </span>
          </span>
          <Faces entry={entry} own={own} className={FACES_CLASS} />
          <span className={STANDING_CLASS}>
            <Standing entry={entry} />
          </span>
          <span className={cn(SCORE_CLASS, "font-mono text-sm font-semibold tabular-nums")}>
            {entry.score}
            <span className="sr-only"> {m.league_points_label()}</span>
          </span>
          {end}
        </>
      )}
    </RowLink>
  )
}

/** A league with no score yet: its name, size and faces, nothing to rank it by. */
function WaitingCard({ entry, own }: { entry: LeagueBoardEntry; own: MyLeague | undefined }) {
  return (
    <RowLink
      entry={entry}
      own={own}
      className="surface flex h-full items-center gap-3 px-3 py-3 hover:bg-muted"
    >
      {(end) => (
        <>
          <LeagueMark entry={entry} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-medium">{entry.name}</span>
            <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
              <span className="truncate">
                <MemberCount entry={entry} />
              </span>
              {/* Below the active line the table has no verified column, so the few who joined show here, out of
                  the number that puts the league in the ranking. */}
              {entry.verified > 0 ? (
                <>
                  <span aria-hidden>·</span>
                  <span className="shrink-0 font-medium text-verified">
                    {m.league_board_verified_progress({
                      count: entry.verified,
                      min: LEAGUE_ACTIVE_MIN
                    })}
                  </span>
                </>
              ) : null}
            </span>
          </span>
          <Faces entry={entry} own={own} />
          {end}
        </>
      )}
    </RowLink>
  )
}

/** The person's place in their own league, where others see only "Friend league". */
function OwnStanding({ league }: { league: MyLeague }) {
  return league.standing
    ? m.my_league_standing({
        place: league.standing.place,
        count: league.members,
        points: number(league.standing.points)
      })
    : m.my_league_waiting({ count: league.members })
}

/** People in a company league, members who joined a friend league: one wording for both. */
function MemberCount({ entry }: { entry: LeagueBoardEntry }) {
  return m.league_board_people({ count: entry.members })
}

/** Verified members; a friend league below the active line still shows its count, only without the mark. */
function Standing({ entry }: { entry: LeagueBoardEntry }) {
  if (entry.verified >= LEAGUE_ACTIVE_MIN) return <VerifiedCount count={entry.verified} />
  if (entry.kind === "friend") {
    return (
      <span className="text-xs text-muted-foreground">
        <CountLabel count={entry.verified} />
      </span>
    )
  }
  return <AutoChip />
}

function VerifiedCount({ count }: { count: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-verified">
      <VerifiedMark size={14} color="var(--verified)" />
      <CountLabel count={count} />
    </span>
  )
}

/** "10 verified" on wider screens; on a phone the bare number, so the league's name keeps its room. */
function CountLabel({ count }: { count: number }) {
  return (
    <>
      <span aria-hidden className="tabular-nums sm:hidden">
        {count}
      </span>
      <span className="max-sm:sr-only">{m.league_board_verified({ count })}</span>
    </>
  )
}

/** The same dashed chip wherever "automatic" appears, so the table and its explanation match. */
function AutoChip() {
  return (
    <span className="inline-flex shrink-0 items-center rounded-full border border-dashed px-2 py-0.5 text-[0.6875rem] font-normal text-muted-foreground">
      {m.league_board_auto()}
    </span>
  )
}

/** What the ranked table's columns mean, each term drawn the way the table draws it. */
function Legend() {
  const items = [
    {
      term: (
        <span className="font-mono font-semibold text-foreground">
          {m.league_board_legend_score_term()}
        </span>
      ),
      key: "score",
      text: m.league_board_legend_score()
    },
    {
      term: (
        <span className="inline-flex items-center gap-1 font-medium text-verified">
          <VerifiedMark size={14} color="var(--verified)" />
          {m.league_board_legend_verified_term()}
        </span>
      ),
      key: "verified",
      text: m.league_board_legend_verified()
    }
  ]
  return (
    // One column for the terms, as wide as the longest in this language, so every explanation starts at the same line.
    <dl className="grid grid-cols-[max-content_1fr] gap-x-3 gap-y-1.5 px-1 text-xs text-muted-foreground">
      {items.map((item) => (
        <div key={item.key} className="col-span-2 grid grid-cols-subgrid">
          <dt className="flex h-4 shrink-0 items-center">{item.term}</dt>
          <dd className="text-pretty">{item.text}</dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * A friend league's members as letters for outsiders; its own members see the faces. As many as the letters, so
 * the column keeps its width.
 */
function Faces({
  entry,
  own,
  className
}: {
  entry: LeagueBoardEntry
  own?: MyLeague
  className?: string
}) {
  const faces = own ? own.faces.slice(0, FRIEND_FACES) : entry.faces
  const initials = own ? [] : entry.initials
  return (
    <span aria-hidden className={cn("flex shrink-0 items-center -space-x-2", className)}>
      {initials.map((initial, index) => (
        <span
          key={index}
          className="flex size-6 items-center justify-center rounded-full bg-accent text-[0.6875rem] font-semibold text-foreground ring-2 ring-card"
        >
          {initial}
        </span>
      ))}
      {faces.map((face) => (
        <img
          key={face.login}
          src={avatarSrc(face.avatarUrl, 24)}
          alt=""
          width={24}
          height={24}
          loading="lazy"
          className="size-6 rounded-full bg-muted ring-2 ring-card"
        />
      ))}
    </span>
  )
}
