import type {
  PlayerFacts,
  Stat,
  StatKey,
  StatPart,
  StatPartId,
  StatSummary
} from "@/types/player.types"
import {
  ACT,
  COM,
  CON,
  DISPLAY_CURVE,
  EXP,
  IMP,
  LANGUAGE_MIN_SHARE,
  REP
} from "@/constants/scoring.constants"

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

/** Logarithmic scale from 0 to `fullAt`: the first steps are quick, the rest get harder. `soft` enlarges the first step. */
const logScale = (value: number, fullAt: number, soft = 1) =>
  clamp01(Math.log10(1 + Math.max(0, value) / soft) / Math.log10(1 + fullAt / soft))

function part(id: StatPartId, ratio: number, max: number): StatPart {
  return { id, points: Math.round(clamp01(ratio) * max * 10) / 10, max }
}

/** Carries the raw score to the FIFA scale without rounding; linear between the `DISPLAY_CURVE` points. */
export function toExactDisplayScore(raw: number): number {
  const value = Math.min(100, Math.max(0, raw))
  for (let index = 1; index < DISPLAY_CURVE.length; index += 1) {
    const [x0, y0] = DISPLAY_CURVE[index - 1] ?? [0, 0]
    const [x1, y1] = DISPLAY_CURVE[index] ?? [100, 100]
    if (value <= x1) return y0 + ((value - x0) / (x1 - x0)) * (y1 - y0)
  }
  return DISPLAY_CURVE[DISPLAY_CURVE.length - 1]?.[1] ?? value
}

/** Integer score shown on the card. */
export function toDisplayScore(raw: number): number {
  return Math.round(toExactDisplayScore(raw))
}

function makeStat(summary: StatSummary, parts: StatPart[]): Stat {
  const raw = Math.min(
    100,
    parts.reduce((total, item) => total + item.points, 0)
  )
  return {
    key: summary.key,
    value: toDisplayScore(raw),
    raw,
    summary,
    parts
  }
}

/**
 * How each count-driven part scores its count. The stats below use these, and the scout note's goals replay
 * them with higher counts, so both always follow the same formula.
 */
export const PART_SCORERS = {
  act_contributions: (count: number) =>
    part(
      "act_contributions",
      logScale(count, ACT.contributions.fullAt, ACT.contributions.soft),
      ACT.contributions.max
    ),
  imp_stars: (count: number) => part("imp_stars", logScale(count, IMP.stars.fullAt), IMP.stars.max),
  com_followers: (count: number) =>
    part(
      "com_followers",
      logScale(count, COM.followers.fullAt, COM.followers.soft),
      COM.followers.max
    ),
  rep_prs: (count: number) =>
    part("rep_prs", logScale(count, REP.externalPrs.fullAt), REP.externalPrs.max),
  rep_reviews: (count: number) =>
    part("rep_reviews", logScale(count, REP.reviews.fullAt), REP.reviews.max),
  con_days: (count: number) => part("con_days", count / CON.activeDays.fullAt, CON.activeDays.max)
} as const satisfies Partial<Record<StatPartId, (count: number) => StatPart>>

export type ScoredPartId = keyof typeof PART_SCORERS

/** The same stat with one part scored from a new count; the other parts stay as they are. */
export function withPartCount(stat: Stat, id: ScoredPartId, count: number): Stat {
  return makeStat(
    stat.summary,
    stat.parts.map((item) => (item.id === id ? PART_SCORERS[id](count) : item))
  )
}

/* ---------- Shared measures (badges and titles use them too) ---------- */

const CONVENTIONAL =
  /^(feat|fix|chore|docs|refactor|test|tests|style|perf|build|ci|revert)(\([^)]+\))?!?: \S/

export const isConventional = (message: string) => CONVENTIONAL.test(message.trim())

export function longestStreak(calendar: PlayerFacts["calendar"]): number {
  let best = 0
  let current = 0
  for (const day of calendar) {
    current = day.count > 0 ? current + 1 : 0
    best = Math.max(best, current)
  }
  return best
}

/** Last 52 weeks; the calendar spans 365-371 days, so the leading extra days aren't counted. */
export function activeWeeks(calendar: PlayerFacts["calendar"]): number {
  const days = calendar.slice(-52 * 7)
  let weeks = 0
  for (let start = 0; start < days.length; start += 7) {
    if (days.slice(start, start + 7).some((day) => day.count > 0)) weeks += 1
  }
  return weeks
}

/** Number of days with contributions in the last 365 days. */
const activeDays = (calendar: PlayerFacts["calendar"]) =>
  calendar.slice(-365).filter((day) => day.count > 0).length

export function checkSuccessRate(facts: PlayerFacts): { rate: number; total: number } {
  let success = 0
  let total = 0
  for (const repo of facts.activeRepos) {
    for (const state of repo.checkStates) {
      if (state === "PENDING" || state === "EXPECTED") continue
      total += 1
      if (state === "SUCCESS") success += 1
    }
  }
  return { rate: total === 0 ? 0 : success / total, total }
}

/**
 * The larger of the last year's and the all-time commit share; the yearly share for old records without history.
 * AI agent and bot commits are subtracted from the denominator: the work is then shared among the humans who
 * directed it, in proportion to their shares. If the only human contributor is the founder, all the agent work goes to them. The denominator counts as at least
 * `IMP.minShareBase` commits: so that a contributor with a few commits in an agent-heavy repo doesn't take
 * most of the stars.
 */
export function orgCommitShare(repo: {
  yearCommits: number
  userYearCommits: number
  allCommits?: number
  userAllCommits?: number
  agentYearCommits?: number
  agentAllCommits?: number
}): number {
  const ratio = (mine: number, total: number, agents = 0) =>
    mine > 0 ? clamp01(mine / Math.max(total - agents, IMP.minShareBase)) : 0
  return Math.max(
    ratio(repo.userYearCommits, repo.yearCommits, repo.agentYearCommits),
    ratio(repo.userAllCommits ?? 0, repo.allCommits ?? 0, repo.agentAllCommits)
  )
}

type OrgCredit = { repo: string; stars: number; forks: number; share: number }

/** Stars from organization repos, by commit share: the larger of the last year's and the all-time share. */
function orgCredits(facts: PlayerFacts): OrgCredit[] {
  return facts.activeRepos
    .filter((repo) => repo.isOrg && repo.yearCommits > 0 && repo.userYearCommits > 0)
    .map((repo) => {
      const share = orgCommitShare(repo)
      return {
        repo: repo.nameWithOwner,
        stars: repo.stars * share,
        forks: repo.forks * share,
        share
      }
    })
    .sort((a, b) => b.stars - a.stars)
}

/** Own repos: the detailed list and the 100 most-starred repos are merged, each repo once. */
function ownedTotals(facts: PlayerFacts): { stars: number; forks: number } {
  const repos = new Map<string, { stars: number; forks: number }>()
  for (const repo of facts.ownedRepos) repos.set(repo.name.toLowerCase(), repo)
  for (const repo of facts.starredRepos ?? []) {
    if (!repos.has(repo.name.toLowerCase())) repos.set(repo.name.toLowerCase(), repo)
  }
  let stars = 0
  let forks = 0
  for (const repo of repos.values()) {
    stars += repo.stars
    forks += repo.forks
  }
  return { stars, forks }
}

export function creditedStars(facts: PlayerFacts) {
  return ownedTotals(facts).stars + orgCredits(facts).reduce((sum, credit) => sum + credit.stars, 0)
}

/** Commits above `repoYearCap` a year in a single repo: automation beyond human pace. */
export function automatedCommits(facts: PlayerFacts): number {
  return (facts.repoCommits ?? []).reduce(
    (sum, repo) => sum + Math.max(0, repo.commits - ACT.repoYearCap),
    0
  )
}

/** Language shares: own repos and active organization repos together, each repo once. */
function languageShares(facts: PlayerFacts): { name: string; share: number }[] {
  const sizes = new Map<string, number>()
  const add = (languages: { name: string; size: number }[]) => {
    for (const language of languages) {
      sizes.set(language.name, (sizes.get(language.name) ?? 0) + language.size)
    }
  }
  const ownedNames = new Set(
    facts.ownedRepos.map((repo) => `${facts.login}/${repo.name}`.toLowerCase())
  )
  for (const repo of facts.ownedRepos) add(repo.languages)
  for (const repo of facts.activeRepos) {
    if (repo.isOrg && !ownedNames.has(repo.nameWithOwner.toLowerCase())) add(repo.languages)
  }

  const total = [...sizes.values()].reduce((sum, size) => sum + size, 0)
  if (total === 0) return []
  return [...sizes.entries()]
    .map(([name, size]) => ({ name, share: size / total }))
    .sort((a, b) => b.share - a.share)
}

export const significantLanguages = (facts: PlayerFacts) =>
  languageShares(facts).filter((language) => language.share >= LANGUAGE_MIN_SHARE)

/* ---------- Statlar ---------- */

function activity(facts: PlayerFacts): Stat {
  const days = facts.calendar.slice(-365)
  const raw = days.reduce((sum, day) => sum + day.count, 0)
  const capped = days.reduce((sum, day) => sum + Math.min(day.count, ACT.dailyCap), 0)
  // The calendar doesn't split by repo; it is scaled down by automation's share of the total.
  const human = raw === 0 ? 1 : clamp01((raw - automatedCommits(facts)) / raw)
  const total = Math.round(capped * human)
  return makeStat({ key: "act", contributions: total }, [PART_SCORERS.act_contributions(total)])
}

function impact(facts: PlayerFacts): Stat {
  const credits = orgCredits(facts)
  const owned = ownedTotals(facts)
  const stars = owned.stars + credits.reduce((sum, credit) => sum + credit.stars, 0)
  const forks = owned.forks + credits.reduce((sum, credit) => sum + credit.forks, 0)

  return makeStat({ key: "imp", stars: Math.round(stars), forks: Math.round(forks) }, [
    PART_SCORERS.imp_stars(stars),
    part("imp_forks", logScale(forks, IMP.forks.fullAt), IMP.forks.max)
  ])
}

function community(facts: PlayerFacts): Stat {
  return makeStat({ key: "com", followers: facts.followers }, [
    PART_SCORERS.com_followers(facts.followers)
  ])
}

/** PRs merged in someone else's project; those in organizations the player maintains get a low weight. */
export function externalPrs(facts: PlayerFacts): number {
  const ownOrg = Math.min(
    facts.mergedExternalPrs,
    (facts.ownOrgPrs ?? []).reduce((sum, item) => sum + item.prs, 0)
  )
  return Math.round(facts.mergedExternalPrs - ownOrg * (1 - REP.ownOrgPrWeight))
}

/** Lifetime reviews; the last year for old records without a yearly breakdown. */
export function lifetimeReviews(facts: PlayerFacts): number {
  if (!facts.yearly.some((year) => year.reviews !== undefined)) return facts.lastYear.reviews
  return facts.yearly.reduce((sum, year) => sum + (year.reviews ?? 0), 0)
}

function respect(facts: PlayerFacts): Stat {
  const prs = externalPrs(facts)
  const reviews = lifetimeReviews(facts)
  return makeStat({ key: "rep", prs, reviews }, [
    PART_SCORERS.rep_prs(prs),
    PART_SCORERS.rep_reviews(reviews)
  ])
}

/** Elapsed part of the year (0-1); so that in January the new year isn't counted as missing and doesn't lower consistency. */
function yearElapsed(now: Date): number {
  const year = now.getUTCFullYear()
  const start = Date.UTC(year, 0, 1)
  return (now.getTime() - start) / (Date.UTC(year + 1, 0, 1) - start)
}

function consistency(facts: PlayerFacts, now: Date): Stat {
  const days = activeDays(facts.calendar)
  const streak = longestStreak(facts.calendar)
  const currentYear = now.getUTCFullYear()
  const recentYears = [...facts.yearly].sort((a, b) => b.year - a.year).slice(0, CON.years.span)
  const activeYears = recentYears.filter(
    (year) =>
      year.total >= CON.years.minContributions * (year.year === currentYear ? yearElapsed(now) : 1)
  )

  return makeStat({ key: "con", days, streak }, [
    PART_SCORERS.con_days(days),
    part("con_streak", logScale(streak, CON.streak.fullAt), CON.streak.max),
    part("con_years", activeYears.length / CON.years.span, CON.years.max)
  ])
}

function career(facts: PlayerFacts): Stat {
  const { fullAt, soft, max, yearCap } = EXP.lifetime
  const lifetime = facts.yearly.reduce((sum, year) => sum + Math.min(year.total, yearCap), 0)
  const years = facts.yearly.filter((year) => year.total >= EXP.activeYears.minContributions).length

  return makeStat({ key: "exp", years, contributions: lifetime }, [
    part("exp_lifetime", logScale(lifetime, fullAt, soft), max),
    part("exp_years", years / EXP.activeYears.fullAt, EXP.activeYears.max)
  ])
}

export function computeStats(facts: PlayerFacts, now: Date): Record<StatKey, Stat> {
  return {
    act: activity(facts),
    imp: impact(facts),
    com: community(facts),
    rep: respect(facts),
    con: consistency(facts, now),
    exp: career(facts)
  }
}
