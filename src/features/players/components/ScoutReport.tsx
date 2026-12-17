import type { ReactNode } from "react"

import {
  Activity,
  CalendarCheck,
  Fingerprint,
  Minus,
  Star,
  TrendingDown,
  TrendingUp,
  Users
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { cn } from "cn"

import type { BenchmarkKey, PlayerDetail } from "@/types/player.types"

import { number, percent } from "@/helpers/player-text"

import { RepoLink, WithRepoLink } from "@/features/players/components/RepoLink"
import { ScoutNote } from "@/features/players/components/ScoutNote"
import { WeeklyLine } from "@/features/players/components/WeeklyLine"
import { personalNotes } from "@/features/players/helpers/personal-notes"
import {
  benchmarkOf,
  isMostlyPrivate,
  privateShare,
  teamSplit,
  topShare,
  weeklyPace
} from "@/features/players/helpers/scout-report"
import type { StrongStat } from "@/features/players/helpers/strong-stat"
import * as m from "@/paraglide/messages.js"

type ScoutReportProps = {
  player: PlayerDetail
  /** The card's real rating; null while it must stay hidden (reveal, special faces). */
  ovr: number | null
  strong: StrongStat | null
  isOwner: boolean
}

/**
 * The profile's scouting report: four cards that answer how the player works (activity, consistency,
 * teamwork, impact) from the card's own figures, then the scout note, dosed by the card's level.
 */
export function ScoutReport({ player, ovr, strong, isOwner }: ScoutReportProps) {
  const pool = player.benchmarkPool
  const quiet = player.year.activeDays === 0 && player.career.stars === 0
  const share = (key: BenchmarkKey) => topShare(benchmarkOf(player.benchmarks, key))
  const hasShare = (["commits", "activeDays", "longestStreak", "stars", "followers"] as const).some(
    (key) => share(key) !== null
  )

  return (
    <section aria-labelledby="scout-report-heading" className="flex flex-col gap-4">
      {/* Says who the "top %" chips are measured against, beside the title, only when one is shown. */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="scout-report-heading" className="text-xl font-semibold text-balance">
          {m.scout_report_title()}
        </h2>
        {hasShare && !quiet ? (
          <p className="text-xs text-balance text-muted-foreground">
            {pool.position
              ? m.compare_title_position({ count: number(pool.total - 1), position: pool.position })
              : m.compare_title({ count: number(pool.total - 1) })}
          </p>
        ) : null}
      </div>

      {/* A profile with nothing public yet would get four cards of zeros; the note's first steps say enough. */}
      {quiet ? null : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {/* Paired by height in two columns: the two tall cards side by side, then the two short ones. Where
              the column is narrow the tall ones take a row each and only the short ones stay paired. */}
          <ActivityCard player={player} commitsTop={share("commits")} className={WIDE_ON_NARROW} />
          <TeamCard player={player} className={WIDE_ON_NARROW} />
          <ConsistencyCard
            player={player}
            daysTop={share("activeDays")}
            streakTop={share("longestStreak")}
          />
          <ImpactCard player={player} starsTop={share("stars")} followersTop={share("followers")} />
        </div>
      )}

      <ScoutNote
        login={player.login}
        ovr={ovr}
        isOwner={isOwner}
        archetype={player.archetype}
        stats={player.stats}
        strong={strong}
        peers={player.tierPeers}
        weeklyTotals={player.year.weeklyTotals ?? []}
        workStyle={player.workStyle}
        topRepos={player.topRepos}
        repoCount={player.positionBreakdown.repoCount}
      />
    </section>
  )
}

/** The tall cards take a whole row on phones and in the narrow middle widths beside the card column. */
const WIDE_ON_NARROW = "max-sm:col-span-2 md:max-lg:col-span-2"

function TraitCard({
  icon: Icon,
  title,
  className,
  children
}: {
  icon: LucideIcon
  title: string
  className?: string
  children: ReactNode
}) {
  return (
    <article className={cn("surface flex min-w-0 flex-col gap-3 p-4 max-sm:p-3", className)}>
      <header className="flex items-center gap-2">
        <span className="grid size-7 shrink-0 place-items-center rounded-md bg-chart-home/10 text-chart-home">
          <Icon aria-hidden className="size-4" />
        </span>
        <h3 className="text-sm font-medium text-balance">{title}</h3>
      </header>
      {children}
    </article>
  )
}

/** The card's headline figure: a big number with what it counts beside it. */
function Figure({
  value,
  suffix,
  label,
  top
}: {
  value: string
  suffix?: string
  label: string
  top?: number | null
}) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span className="font-mono text-2xl leading-none font-semibold tabular-nums">
        {value}
        {suffix ? (
          <span className="text-sm font-normal text-muted-foreground">{suffix}</span>
        ) : null}
      </span>
      <span className="text-xs text-balance text-muted-foreground">{label}</span>
      {top ? <TopChip pct={top} /> : null}
    </p>
  )
}

function TopChip({ pct }: { pct: number }) {
  return (
    <span className="rounded-full bg-chart-home/10 px-1.5 py-0.5 font-mono text-[11px] leading-none font-medium whitespace-nowrap text-chart-home tabular-nums">
      {m.scout_top({ pct: percent(pct) })}
    </span>
  )
}

/** A secondary figure; its "top %" chip follows the label it qualifies, as on the headline figure. */
function Row({ label, value, top }: { label: string; value: ReactNode; top?: number | null }) {
  return (
    <li className="flex items-baseline justify-between gap-3 text-sm">
      <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="text-balance text-muted-foreground">{label}</span>
        {top ? <TopChip pct={top} /> : null}
      </span>
      <span className="shrink-0 font-mono font-semibold tabular-nums">{value}</span>
    </li>
  )
}

function ActivityCard({
  player,
  commitsTop,
  className
}: {
  player: PlayerDetail
  commitsTop: number | null
  className?: string
}) {
  const { summary } = player.stats.act
  const contributions = summary.key === "act" ? summary.contributions : 0
  const weekly = player.year.weeklyTotals
  const tempo = personalNotes(player.login, weekly ?? [], undefined).find(
    (note) => note.kind === "tempo"
  )
  // Without a clear change of pace, the line still says what the recent weeks look like.
  const pace = weeklyPace(weekly)
  return (
    <TraitCard icon={Activity} title={m.trait_activity()} className={className}>
      <Figure value={number(contributions)} label={m.trait_activity_value()} />
      {weekly ? (
        <div className="flex min-h-16 flex-1 [&_svg]:absolute [&_svg]:inset-0">
          <WeeklyLine totals={weekly} />
        </div>
      ) : null}
      {/* The tempo line explains the chart, so it sits right under it; the commits row closes the card. */}
      {tempo?.kind === "tempo" ? (
        <p className="flex items-start gap-2 text-xs text-balance text-muted-foreground">
          {tempo.direction === "up" ? (
            <TrendingUp aria-hidden className="size-4 shrink-0 text-chart-home" />
          ) : (
            <TrendingDown aria-hidden className="size-4 shrink-0" />
          )}
          {tempo.times !== null
            ? m.personal_tempo_times({
                from: number(tempo.from),
                to: number(tempo.to),
                times: number(tempo.times)
              })
            : (tempo.direction === "up" ? m.personal_tempo_up : m.personal_tempo_down)({
                from: number(tempo.from),
                to: number(tempo.to)
              })}
        </p>
      ) : pace && pace.from + pace.to > 0 ? (
        <p className="flex items-start gap-2 text-xs text-balance text-muted-foreground">
          <Minus aria-hidden className="size-4 shrink-0" />
          {pace.to === 0
            ? m.personal_tempo_none()
            : m.personal_tempo_steady({ to: number(pace.to) })}
        </p>
      ) : null}
      <ul className="mt-auto flex flex-col gap-1.5">
        <Row label={m.compare_commits()} value={number(player.year.commits)} top={commitsTop} />
      </ul>
    </TraitCard>
  )
}

function ConsistencyCard({
  player,
  daysTop,
  streakTop
}: {
  player: PlayerDetail
  daysTop: number | null
  streakTop: number | null
}) {
  return (
    <TraitCard icon={CalendarCheck} title={m.trait_consistency()}>
      <Figure
        value={number(player.year.activeDays)}
        suffix="/365"
        label={m.trait_consistency_value()}
        top={daysTop}
      />
      <ul className="mt-auto flex flex-col gap-1.5">
        <Row label={m.compare_streak()} value={number(player.year.longestStreak)} top={streakTop} />
      </ul>
    </TraitCard>
  )
}

const LEAN_TEXT = {
  own: m.trait_team_own,
  team: m.trait_team_team,
  mixed: m.trait_team_mixed
} as const

function TeamCard({ player, className }: { player: PlayerDetail; className?: string }) {
  const split = teamSplit(player.workStyle)
  const { summary } = player.stats.rep
  const year = [
    { label: m.year_prs(), value: player.year.prs },
    { label: m.year_reviews(), value: player.year.reviews }
  ]
  // Where the public commits go, when the numbers clearly show it; or why the counts look low.
  const mostlyPrivate = isMostlyPrivate(privateShare(player.year.weeklyTotals, player.workStyle))
  const where = personalNotes(player.login, player.year.weeklyTotals ?? [], player.workStyle).find(
    (note) => note.kind === "focus" || note.kind === "spread"
  )
  return (
    <TraitCard icon={Users} title={m.trait_team()} className={className}>
      {/* Same shape on every card: with too few public commits the bar stays empty and says why. */}
      {split ? (
        <div className="flex flex-col gap-1.5">
          <p className="text-sm font-medium text-balance">{LEAN_TEXT[split.lean]()}</p>
          <div aria-hidden className="flex h-1.5 overflow-hidden rounded-full bg-muted">
            <span className="h-full bg-chart-home" style={{ width: `${split.ownPct}%` }} />
          </div>
          <p className="flex flex-wrap justify-between gap-x-3 text-xs text-muted-foreground">
            <span>{m.trait_team_own_repos({ pct: percent(split.ownPct) })}</span>
            <span>{m.trait_team_other_repos({ pct: percent(100 - split.ownPct) })}</span>
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          <p className="text-sm font-medium text-balance text-muted-foreground">
            {m.trait_team_unknown()}
          </p>
          <div aria-hidden className="h-1.5 rounded-full bg-muted" />
          <p className="text-xs text-balance text-muted-foreground">
            {m.trait_team_unknown_hint()}
          </p>
        </div>
      )}
      <div className="flex flex-col gap-1">
        <p className="text-xs text-muted-foreground">{m.year_title()}</p>
        <dl className="grid grid-cols-2 gap-x-4">
          {year.map((item) => (
            <div key={item.label} className="flex flex-col gap-0.5">
              <dt className="text-xs text-muted-foreground">{item.label}</dt>
              <dd className="font-mono text-xl leading-tight font-semibold tabular-nums">
                {number(item.value)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      {mostlyPrivate || where ? (
        <p className="flex items-start gap-2 text-xs text-balance text-muted-foreground">
          <Fingerprint aria-hidden className="size-4 shrink-0 text-chart-home" />
          {mostlyPrivate ? (
            m.trait_team_private_note()
          ) : where?.kind === "focus" && player.workStyle?.top ? (
            <WithRepoLink
              format={(repo) => m.personal_focus({ pct: percent(where.pct), repo })}
              link={
                <RepoLink fullName={player.workStyle.top} label={where.repo} login={player.login} />
              }
            />
          ) : where?.kind === "spread" ? (
            (where.atLeast ? m.personal_spread_at_least : m.personal_spread)({
              count: number(where.repos)
            })
          ) : null}
        </p>
      ) : null}
      {summary.key === "rep" ? (
        <ul className="mt-auto flex flex-col gap-1.5">
          <Row label={m.trait_team_external()} value={number(summary.prs)} />
        </ul>
      ) : null}
    </TraitCard>
  )
}

function ImpactCard({
  player,
  starsTop,
  followersTop
}: {
  player: PlayerDetail
  starsTop: number | null
  followersTop: number | null
}) {
  return (
    <TraitCard icon={Star} title={m.trait_impact()}>
      <Figure value={number(player.career.stars)} label={m.trait_impact_value()} top={starsTop} />
      <ul className="mt-auto flex flex-col gap-1.5">
        <Row
          label={m.compare_followers()}
          value={number(player.career.followers)}
          top={followersTop}
        />
      </ul>
    </TraitCard>
  )
}
