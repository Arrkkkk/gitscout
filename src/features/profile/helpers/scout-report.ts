import type { Benchmark, BenchmarkKey, Rarity, WorkStyle } from "@/types/player.types"
import { RARITY_THRESHOLDS } from "@/constants/scoring.constants"

import type { PeerRow, TierPeers } from "@/helpers/scoring/tier-peers"

/**
 * How the scout note talks to a card. A top card gets praise only; gold and silver get their gaps and goals;
 * bronze gets goals plus a few habits; a card under 50 gets a beginner's checklist and no comparisons.
 */
export type ScoutBand = "top" | "gold" | "silver" | "bronze" | "starter"

/** From here up a card is praised, not coached: nearly icon, and well inside the top of gold. */
const TOP_FROM = 85
/** Below this a profile barely uses GitHub yet; ranking it against others only discourages. */
const STARTER_BELOW = 50

export function scoutBand(ovr: number): ScoutBand {
  if (ovr >= TOP_FROM) return "top"
  if (ovr >= tierMin("gold")) return "gold"
  if (ovr >= tierMin("silver")) return "silver"
  return ovr >= STARTER_BELOW ? "bronze" : "starter"
}

function tierMin(rarity: Rarity): number {
  return RARITY_THRESHOLDS.find((threshold) => threshold.rarity === rarity)?.min ?? 0
}

/** Only a placing in the top 15% says something; "top 44%" is where nearly everyone is. */
const TOP_SHARE_MAX = 15

/**
 * "Top 11%" against the benchmark pool, only where it stands out: in the top 15%, and never for a zero, which
 * ties with many others.
 */
export function topShare(benchmark: Benchmark | undefined): number | null {
  if (!benchmark || benchmark.aheadShare === null || benchmark.value <= 0) return null
  const top = Math.max(1, Math.round((1 - benchmark.aheadShare) * 100))
  return top <= TOP_SHARE_MAX ? top : null
}

export function benchmarkOf(benchmarks: Benchmark[], key: BenchmarkKey): Benchmark | undefined {
  return benchmarks.find((item) => item.key === key)
}

/** Below this many public commits, the own/team split says little (same floor as the personal notes). */
const MIN_SPLIT_COMMITS = 20
/** Same cut-offs as the personal notes: 80% own reads as own projects, 30% or less as team projects. */
const OWN_SHARE = 0.8
const TEAM_SHARE = 0.3

export type TeamSplit = {
  /** Share of the year's public commits in the player's own repos, 0–100. */
  ownPct: number
  lean: "own" | "team" | "mixed"
}

export function teamSplit(style: WorkStyle | undefined): TeamSplit | null {
  if (!style || style.commits < MIN_SPLIT_COMMITS) return null
  const own = style.own / style.commits
  return {
    ownPct: Math.round(own * 100),
    lean: own >= OWN_SHARE ? "own" : own <= TEAM_SHARE ? "team" : "mixed"
  }
}

/** Where the player trails the near-rivals' average most, by share; for the note's "gaps". */
export function peerGaps(peers: TierPeers | null, limit = 2): PeerRow[] {
  if (!peers) return []
  return peers.rows
    .filter((row) => row.average > 0 && row.value < row.average)
    .sort((a, b) => a.value / a.average - b.value / b.average)
    .slice(0, limit)
}

export type StarterStep =
  | { kind: "repo"; none: boolean }
  | { kind: "commits" }
  | { kind: "regular"; days: number }
  | { kind: "community"; none: boolean }

/**
 * A beginner's checklist. Habits GitHub data can't show (branches, small commits, starring) are written as
 * suggestions; a line states a fact only when the card's data shows it, such as no public repo with code.
 */
export function starterSteps(input: {
  repoCount: number
  activeDays: number
  externalPrs: number
}): StarterStep[] {
  return [
    { kind: "repo", none: input.repoCount === 0 },
    { kind: "commits" },
    { kind: "regular", days: input.activeDays },
    { kind: "community", none: input.externalPrs === 0 }
  ]
}

/** At least this share of the year private reads as "mostly private", as in the personal notes. */
const MOSTLY_PRIVATE = 50

/**
 * The year's private contributions as a share of all, 0–100; null when none are reported. Same sum as the
 * personal notes, so the card and the note never disagree.
 */
export function privateShare(
  weeklyTotals: number[] | undefined,
  style: WorkStyle | undefined
): number | null {
  const total = (weeklyTotals ?? []).reduce((sum, value) => sum + value, 0)
  const count = style?.private ?? 0
  if (total <= 0 || count <= 0) return null
  return Math.min(100, Math.round((count / total) * 100))
}

export const isMostlyPrivate = (share: number | null) => share !== null && share >= MOSTLY_PRIVATE

/** Weeks counted as "the last three months", as in the personal notes; the unfinished week is left out. */
const RECENT_WEEKS = 13

/**
 * The weekly average over the last three full months and over the rest of the year, as the tempo note
 * measures them; null with fewer than half a year of weeks.
 */
export function weeklyPace(
  weeklyTotals: number[] | undefined
): { from: number; to: number } | null {
  const full = (weeklyTotals ?? []).slice(0, -1)
  if (full.length < RECENT_WEEKS * 2) return null
  const average = (values: number[]) =>
    values.reduce((sum, value) => sum + value, 0) / values.length
  return {
    from: Math.round(average(full.slice(0, -RECENT_WEEKS))),
    to: Math.round(average(full.slice(-RECENT_WEEKS)))
  }
}
