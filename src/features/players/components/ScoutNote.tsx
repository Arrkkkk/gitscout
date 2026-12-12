import type { ReactNode } from "react"

import { useQuery } from "@tanstack/react-query"
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  FolderGit2,
  GitBranch,
  Heart,
  Sparkles,
  Star,
  Trophy
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { cn } from "cn"

import type { Archetype, Stat, StatKey, TopRepo, WorkStyle } from "@/types/player.types"

import {
  archetypeNote,
  number,
  rarityLabel,
  statLabel,
  strongStatText
} from "@/helpers/player-text"
import type { RepoCheckId, RepoReport } from "@/helpers/repo-checks"
import type { PeerMetric, TierPeers } from "@/helpers/scoring/tier-peers"

import { RichInlineText } from "@/components/shared/RichText"
import { repoChecksQueryOptions } from "@/features/players/api/repo-checks.queries"
import { RepoLink, WithRepoLink } from "@/features/players/components/RepoLink"
import { goalsOverall, statGoals, tierPaths } from "@/features/players/helpers/scout-goals"
import type { LeverId, StatGoal, TierPaths } from "@/features/players/helpers/scout-goals"
import {
  isMostlyPrivate,
  peerGaps,
  privateShare,
  scoutBand,
  starterSteps
} from "@/features/players/helpers/scout-report"
import type { StarterStep } from "@/features/players/helpers/scout-report"
import type { StrongStat } from "@/features/players/helpers/strong-stat"
import * as m from "@/paraglide/messages.js"

type ScoutNoteProps = {
  login: string
  archetype: Archetype
  stats: Record<StatKey, Stat>
  /** A bronze or silver card's stat that plays in a higher tier; the one strength the card can't show. */
  strong?: StrongStat | null
  /** The card's real rating, for the level and the goals; null while it must stay hidden (reveal, special faces). */
  ovr: number | null
  /** The repo checklist is asked for only on the owner's own profile. */
  isOwner: boolean
  /** The last 52 weeks' contributions and the public commits boiled down, to tell a mostly private year. */
  weeklyTotals: number[]
  workStyle?: WorkStyle
  /** Last year beside the average card a few points above; its biggest gaps become "to work on" lines. */
  peers: TierPeers | null
  topRepos: TopRepo[]
  /** Owned repos with code; zero means the player has no public repo with code yet. */
  repoCount: number
}

const PEER_LABELS: Record<PeerMetric, () => string> = {
  prs: m.scout_peer_prs,
  reviews: m.scout_peer_reviews,
  activeDays: m.scout_peer_activeDays,
  commits: m.scout_peer_commits,
  longestStreak: m.scout_peer_longestStreak
}

const LEVER_TEXT: Record<LeverId, (inputs: { count: string }) => string> = {
  prs: m.scout_lever_prs,
  reviews: m.scout_lever_reviews,
  stars: m.scout_lever_stars,
  followers: m.scout_lever_followers,
  contributions: m.scout_lever_contributions,
  days: m.scout_lever_days
}

const REPO_CHECK_LABELS: Record<RepoCheckId, () => string> = {
  description: m.repo_check_description,
  readme: m.repo_check_readme,
  license: m.repo_check_license,
  homepage: m.repo_check_homepage,
  topics: m.repo_check_topics
}

const leverText = (lever: LeverId, about: number) => LEVER_TEXT[lever]({ count: number(about) })

/** Kept short on purpose: the weakest stat first, then where near rivals are furthest ahead. */
const MAX_GAPS = 2

/**
 * The scout's written note, always open, at most three short blocks dosed by the card's level: a top card gets
 * praise only; gold, silver and bronze get what to work on and the next step (the ways to the next tier when it's
 * within reach, else a few weeks' goals); a card under 50 gets a beginner's checklist. The owner also sees what
 * their repos lack.
 */
export function ScoutNote({
  login,
  archetype,
  stats,
  strong,
  ovr,
  isOwner,
  peers,
  weeklyTotals,
  workStyle,
  topRepos,
  repoCount
}: ScoutNoteProps) {
  const band = ovr === null ? null : scoutBand(ovr)
  const coached = band === "gold" || band === "silver" || band === "bronze"

  const growth = coached ? archetypeNote(archetype, stats).growth.slice(0, MAX_GAPS) : []
  // Near rivals are compared on public counts; for someone working mostly in private repos that gap isn't real.
  const mostlyPrivate = isMostlyPrivate(privateShare(weeklyTotals, workStyle))
  const gaps = coached && !mostlyPrivate ? peerGaps(peers, MAX_GAPS - growth.length) : []
  // One next step: the ways to the next tier when it's within reach, else the few weeks' goals.
  const tier = coached && ovr !== null ? tierPaths(stats, ovr) : null
  const goals = coached && !tier ? statGoals(stats, "short") : []
  const overall = ovr !== null && goals.length > 0 ? goalsOverall(stats, ovr, goals) : null
  const { summary: rep } = stats.rep
  const { summary: con } = stats.con
  const steps =
    band === "starter"
      ? starterSteps({
          repoCount,
          activeDays: con.key === "con" ? con.days : 0,
          externalPrs: rep.key === "rep" ? rep.prs : 0
        })
      : []
  const top = band === "top" ? (topRepos[0] ?? null) : null
  // Asked for as soon as the owner's profile opens, so the list is there without a jump.
  const repoChecks = useQuery({ ...repoChecksQueryOptions(login), enabled: isOwner })
  const checks =
    isOwner &&
    repoChecks.data &&
    (repoChecks.data.repos.length > 0 || repoChecks.data.documenterNeed !== null)
      ? repoChecks.data
      : null

  // In reading order: praise or the one strength, what's missing, then what to do. On wide screens the blocks
  // flow into two balanced columns.
  const blocks: ReactNode[] = []

  if (band === "top") {
    blocks.push(
      // A top card's note is the praise alone; a second heading under "Scout note" would only repeat it.
      <NoteSection key="praise">
        <li className="flex items-start gap-2">
          <Trophy aria-hidden className="mt-0.5 size-4 shrink-0 text-chart-home" />
          {m.scout_praise_top()}
        </li>
        {top ? (
          <li className="flex items-start gap-2">
            <Star aria-hidden className="mt-0.5 size-4 shrink-0 text-chart-home" />
            <WithRepoLink
              format={(repo) =>
                (top.isOrg ? m.scout_praise_org_repo : m.scout_praise_repo)({
                  repo,
                  stars: number(top.stars)
                })
              }
              link={
                <RepoLink
                  fullName={top.fullName}
                  label={top.isOrg ? top.fullName : (top.fullName.split("/")[1] ?? top.fullName)}
                  login={login}
                />
              }
            />
          </li>
        ) : null}
      </NoteSection>
    )
  }
  if (strong) {
    blocks.push(
      <NoteSection key="strong" title={m.scout_strengths_title()}>
        <li data-rarity={strong.rarity} className="flex items-start gap-2 font-medium">
          <Sparkles aria-hidden className="mt-0.5 size-4 shrink-0 text-(--frame-2)" />
          <span>
            {strongStatText(strong)}: <span className="font-mono tabular-nums">{strong.value}</span>
          </span>
        </li>
      </NoteSection>
    )
  }
  if (growth.length > 0 || gaps.length > 0) {
    blocks.push(
      <NoteSection key="gaps" title={m.scout_gaps_title()}>
        {growth.map((text) => (
          <li key={text} className="flex items-start gap-2">
            <ArrowUpRight aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
            {text}
          </li>
        ))}
        {gaps.map((row) => (
          <li key={row.key} className="flex items-start gap-2">
            <ArrowDownRight aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
            {m.scout_gap_peer({
              label: PEER_LABELS[row.key](),
              value: number(row.value),
              average: number(row.average)
            })}
          </li>
        ))}
      </NoteSection>
    )
  }
  if (tier) blocks.push(<TierPathsCard key="tier" tier={tier} />)
  if (goals.length > 0) blocks.push(<GoalsSection key="goals" goals={goals} overall={overall} />)
  if (steps.length > 0) {
    blocks.push(<StepsSection key="steps" title={m.scout_starter_title()} steps={steps} />)
  }

  if (blocks.length === 0 && !checks) return null

  return (
    <div className="surface flex flex-col gap-5 p-4">
      <h3 className="text-sm font-semibold text-balance">{m.archetype_note()}</h3>
      {blocks.length > 0 ? (
        <div
          className={cn(
            "gap-8 *:mb-6 *:break-inside-avoid *:last:mb-0",
            blocks.length > 1 && "sm:columns-2 md:columns-1 lg:columns-2"
          )}
        >
          {blocks}
        </div>
      ) : null}
      {checks ? (
        <div className="border-t pt-4">
          <RepoChecklist report={checks} login={login} />
        </div>
      ) : null}
    </div>
  )
}

/** A titled list; without a title it reads straight under the note's own heading. */
function NoteSection({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 text-sm">
      {title ? <h4 className="font-medium text-balance">{title}</h4> : null}
      <ul className="flex flex-col gap-1.5 text-balance">{children}</ul>
    </section>
  )
}

const STEP_ICONS: Record<StarterStep["kind"], LucideIcon> = {
  repo: FolderGit2,
  commits: GitBranch,
  regular: CalendarDays,
  community: Heart
}

function stepText(step: StarterStep): string {
  switch (step.kind) {
    case "repo":
      return step.none ? m.starter_repo_none() : m.starter_repo_more()
    case "commits":
      return m.starter_commits()
    case "regular":
      return step.days === 0
        ? m.starter_regular_none()
        : m.starter_regular({ days: number(step.days) })
    case "community":
      return step.none ? m.starter_community_none() : m.starter_community()
  }
}

function StepsSection({ title, steps }: { title: string; steps: StarterStep[] }) {
  return (
    <NoteSection title={title}>
      {steps.map((step) => {
        const Icon = STEP_ICONS[step.kind]
        return (
          <li key={step.kind} className="flex items-start gap-2 [&_strong]:font-medium">
            <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-chart-home" />
            <span>
              <RichInlineText text={stepText(step)} />
            </span>
          </li>
        )
      })}
    </NoteSection>
  )
}

function TierPathsCard({ tier }: { tier: TierPaths }) {
  return (
    <section data-rarity={tier.rarity} className="flex flex-col gap-2 text-sm">
      <div className="flex flex-col gap-0.5">
        <h4 className="font-medium text-balance">
          {m.scout_note_tier_title({
            rarity: rarityLabel(tier.rarity),
            from: number(tier.from),
            to: number(tier.to)
          })}
        </h4>
        <p className="text-xs text-balance text-muted-foreground">{m.scout_note_tier_caption()}</p>
      </div>
      <ul className="flex flex-col gap-1.5">
        {tier.paths.map((path) => (
          <li key={path.lever} className="flex items-start gap-2 [&_strong]:text-foreground">
            <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-(--frame-2)" />
            <span className="text-muted-foreground">
              <RichInlineText text={leverText(path.lever, path.about)} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** "70 → 72": where it stands faint, where it would get to in colour. */
function Change({ from, to }: { from: number; to: number }) {
  return (
    <span className="inline-flex items-baseline gap-1 font-mono text-xs tabular-nums">
      <span className="text-muted-foreground">{number(from)}</span>
      <span aria-hidden className="text-muted-foreground">
        →
      </span>
      <span className="sr-only"> </span>
      <span className="font-semibold text-chart-home">{number(to)}</span>
    </span>
  )
}

/** The next few weeks' goals: one per weak stat, and the overall rating once all are met. */
function GoalsSection({
  goals,
  overall
}: {
  goals: StatGoal[]
  overall: { from: number; to: number } | null
}) {
  return (
    <section className="flex flex-col gap-2.5 text-sm">
      <div className="flex items-baseline justify-between gap-3">
        <h4 className="font-medium text-balance">{m.scout_note_goals_title()}</h4>
        {overall ? (
          <p className="flex items-baseline gap-1.5 text-xs text-muted-foreground">
            <span className="italic">{m.scout_note_goals_overall()}</span>
            <Change from={overall.from} to={overall.to} />
          </p>
        ) : null}
      </div>
      <ul className="flex flex-col gap-2">
        {goals.map((goal) => (
          <li key={goal.stat} className="flex flex-col gap-0.5">
            <span className="flex items-baseline justify-between gap-3">
              <span className="font-medium">{statLabel(goal.stat)}</span>
              <Change from={goal.from} to={goal.to} />
            </span>
            <span className="text-xs text-balance text-muted-foreground [&_strong]:text-foreground">
              <RichInlineText text={leverText(goal.lever, goal.about)} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Repo names a row lists before "+N": enough to recognise them, short enough for one line. */
const NAMES_SHOWN = 3
const CHECK_ORDER: readonly RepoCheckId[] = [
  "description",
  "readme",
  "license",
  "topics",
  "homepage"
]

/**
 * What the owner's repos lack, one row per missing item rather than per repo, so ten bare repos still make
 * at most five rows: "Add a license · takvim, legacy".
 */
function RepoChecklist({ report, login }: { report: RepoReport; login: string }) {
  const rows = CHECK_ORDER.map((id) => ({
    id,
    repos: report.repos.filter((repo) => repo.missing.includes(id)).map((repo) => repo.name)
  })).filter((row) => row.repos.length > 0)
  return (
    <section className="flex flex-col gap-2 text-sm">
      <div className="flex flex-col gap-0.5">
        <h4 className="font-medium text-balance">{m.scout_note_repos_title()}</h4>
        <p className="text-xs text-pretty text-muted-foreground">{m.scout_note_repos_caption()}</p>
      </div>
      <ul className="flex flex-col gap-1.5">
        {rows.map((row) => {
          const shown = row.repos.slice(0, NAMES_SHOWN)
          const more = row.repos.length - shown.length
          return (
            <li key={row.id} className="flex flex-wrap items-baseline gap-x-2">
              <span className="inline-block font-medium first-letter:uppercase">
                {m.scout_note_repo_row({ item: REPO_CHECK_LABELS[row.id]() })}
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                {shown.map((name, index) => (
                  <span key={name}>
                    {index > 0 ? ", " : null}
                    <RepoLink fullName={`${login}/${name}`} label={name} login={login} />
                  </span>
                ))}
                {more > 0 ? ` +${number(more)}` : null}
              </span>
            </li>
          )
        })}
      </ul>
      {report.documenterNeed !== null ? (
        <p className="flex items-start gap-2 text-xs text-balance text-muted-foreground [&_strong]:text-foreground">
          <Sparkles aria-hidden className="mt-0.5 size-3.5 shrink-0 text-chart-home" />
          <span>
            <RichInlineText
              text={m.scout_note_repos_documenter({ count: number(report.documenterNeed) })}
            />
          </span>
        </p>
      ) : null}
    </section>
  )
}
