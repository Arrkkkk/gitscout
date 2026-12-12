import type { Rarity, Stat, StatKey, StatSummary } from "@/types/player.types"

import { withPartCount } from "@/helpers/scoring/compute-stats"
import type { ScoredPartId } from "@/helpers/scoring/compute-stats"
import { computeOvr } from "@/helpers/scoring/score-player"

import { nextRarity } from "@/features/players/helpers/next-rarity"

/** A count the card's formula scores; a goal says how much more of it would move a stat. */
export type LeverId = "prs" | "reviews" | "stars" | "followers" | "contributions" | "days"

type Lever = {
  stat: StatKey
  part: ScoredPartId
  count: (summary: StatSummary) => number | null
  /** The most the count can grow by; active days stop at a full year. */
  room?: (summary: StatSummary) => number
}

const LEVERS: Record<LeverId, Lever> = {
  prs: { stat: "rep", part: "rep_prs", count: (s) => (s.key === "rep" ? s.prs : null) },
  reviews: { stat: "rep", part: "rep_reviews", count: (s) => (s.key === "rep" ? s.reviews : null) },
  stars: { stat: "imp", part: "imp_stars", count: (s) => (s.key === "imp" ? s.stars : null) },
  followers: {
    stat: "com",
    part: "com_followers",
    count: (s) => (s.key === "com" ? s.followers : null)
  },
  contributions: {
    stat: "act",
    part: "act_contributions",
    count: (s) => (s.key === "act" ? s.contributions : null)
  },
  days: {
    stat: "con",
    part: "con_days",
    count: (s) => (s.key === "con" ? s.days : null),
    room: (s) => (s.key === "con" ? 365 - s.days : 0)
  }
}

/** Counts that only grow, so a tier path stays true while the player works towards it. */
const TIER_LEVERS: readonly LeverId[] = ["prs", "reviews", "stars", "followers"]

/** The counts that can move each stat, in the order a tie is settled. Seniority has none: only time moves it. */
const GOAL_LEVERS: Partial<Record<StatKey, readonly LeverId[]>> = {
  rep: ["prs", "reviews"],
  con: ["days"],
  act: ["contributions"],
  imp: ["stars"],
  com: ["followers"]
}

const STRONG_FROM = 70

/** How far ahead a goal looks: a few weeks for a short-term goal, a few months for a medium-term one. */
export type Horizon = "short" | "medium"

type HorizonRule = {
  /**
   * The most a goal asks for. Stars and followers aren't in the developer's hands, so they get only a modest
   * share of what the player already has.
   */
  limit: Record<LeverId, (count: number) => number>
  /** How many points the goal lifts a weak stat (stopping at 70) and a strong one. */
  weakStep: number
  strongStep: number
  /** A goal must lift its stat at least this much to be worth a line. */
  minGain: number
  maxGoals: number
}

const HORIZONS: Record<Horizon, HorizonRule> = {
  short: {
    limit: {
      prs: () => 10,
      reviews: () => 20,
      contributions: (count) => Math.max(75, Math.round(count * 0.08)),
      days: () => 15,
      stars: (count) => Math.max(10, Math.round(count * 0.03)),
      followers: (count) => Math.max(10, Math.round(count * 0.03))
    },
    weakStep: 3,
    strongStep: 2,
    minGain: 1,
    maxGoals: 2
  },
  medium: {
    limit: {
      prs: () => 50,
      reviews: () => 100,
      contributions: (count) => Math.max(300, Math.round(count * 0.3)),
      days: () => 60,
      stars: (count) => Math.max(50, Math.round(count * 0.1)),
      followers: (count) => Math.max(50, Math.round(count * 0.1))
    },
    weakStep: 10,
    strongStep: 5,
    minGain: 2,
    maxGoals: 3
  }
}

/**
 * The amount shown: rounded up, never down, to a coarse step. The replay leaves out side gains (a merged PR
 * is also a contribution and an active day), so the exact need is already an upper bound.
 */
export function roundUpAbout(value: number): number {
  const step =
    value <= 10 ? 5 : value <= 100 ? 10 : value <= 1_000 ? 50 : value <= 10_000 ? 500 : 1_000
  return Math.ceil(value / step) * step
}

/** The stat with `extra` more of the lever's count; null when the stored parts don't reproduce the stat. */
function replayStat(stat: Stat, lever: Lever, extra: number): Stat | null {
  const count = lever.count(stat.summary)
  if (count === null || !stat.parts.some((item) => item.id === lever.part)) return null
  // An older summary or a rounded count would replay a different score; better no goal than a wrong one.
  const today = withPartCount(stat, lever.part, count)
  if (Math.abs(today.raw - stat.raw) > 0.05 || today.value !== stat.value) return null
  return withPartCount(stat, lever.part, count + extra)
}

/** The smallest extra amount that passes `reached`, which only turns true as the amount grows; else null. */
function smallestExtra(limit: number, reached: (extra: number) => boolean): number | null {
  if (limit < 1 || !reached(limit)) return null
  let low = 0
  let high = limit
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2)
    if (reached(middle)) high = middle
    else low = middle
  }
  return high
}

/** How much more of the count a goal may ask for: realistic, and within what the count can still grow by. */
function limitOf(stat: Stat, id: LeverId, horizon: Horizon): number {
  const lever = LEVERS[id]
  const count = lever.count(stat.summary) ?? 0
  const room = lever.room ? lever.room(stat.summary) : Number.POSITIVE_INFINITY
  return Math.min(room, HORIZONS[horizon].limit[id](count))
}

/** The shown amount: rounded up when that stays within the limit, else the exact need. */
function aboutWithin(need: number, limit: number): number {
  const rounded = roundUpAbout(need)
  return rounded <= limit ? rounded : need
}

/** One way to the next tier: about this much more of one count. */
export type TierPath = { lever: LeverId; about: number }

export type TierPaths = { rarity: Rarity; from: number; to: number; paths: TierPath[] }

/**
 * The ways to the next tier, each on its own, from the card's own formula with today's figures. Only near a
 * tier, as the progress bar; null when the stored stats don't give the rating or no count gets there.
 */
export function tierPaths(stats: Record<StatKey, Stat>, ovr: number): TierPaths | null {
  const next = nextRarity(ovr)
  if (!next || computeOvr(stats) !== ovr) return null
  const paths = TIER_LEVERS.flatMap((id) => {
    const lever = LEVERS[id]
    const stat = stats[lever.stat]
    const ovrWith = (extra: number) => {
      const replayed = replayStat(stat, lever, extra)
      return replayed ? computeOvr({ ...stats, [lever.stat]: replayed }) : 0
    }
    const limit = limitOf(stat, id, "medium")
    const need = smallestExtra(limit, (extra) => ovrWith(extra) >= next.min)
    if (need === null) return []
    const about = aboutWithin(need, limit)
    return ovrWith(about) >= next.min ? [{ lever: id, about }] : []
  })
  return paths.length > 0 ? { rarity: next.rarity, from: ovr, to: next.min, paths } : null
}

/** A concrete target for one stat: about this much more of its count, and what it does to the rating. */
export type StatGoal = {
  stat: StatKey
  lever: LeverId
  about: number
  from: number
  to: number
}

/** The best realistic goal for one stat: the lever that lifts it most within its limit, the smaller ask on a tie. */
function goalFor(stats: Record<StatKey, Stat>, key: StatKey, horizon: Horizon): StatGoal | null {
  const rule = HORIZONS[horizon]
  const stat = stats[key]
  const options = (GOAL_LEVERS[key] ?? []).flatMap((id): StatGoal[] => {
    const lever = LEVERS[id]
    const limit = limitOf(stat, id, horizon)
    const best = limit >= 1 ? replayStat(stat, lever, limit) : null
    if (!best) return []
    // A weak stat stops at 70, where it stops being weak; never past what the limit reaches.
    const step =
      stat.value < STRONG_FROM
        ? Math.min(STRONG_FROM, stat.value + rule.weakStep)
        : stat.value + rule.strongStep
    const target = Math.min(best.value, 99, step)
    if (target - stat.value < rule.minGain) return []
    const need = smallestExtra(
      limit,
      (extra) => (replayStat(stat, lever, extra)?.value ?? 0) >= target
    )
    if (need === null) return []
    const about = aboutWithin(need, limit)
    const replayed = replayStat(stat, lever, about)
    if (!replayed || replayed.value < target) return []
    return [{ stat: key, lever: id, about, from: stat.value, to: replayed.value }]
  })
  return options.sort((a, b) => b.to - a.to || a.about - b.about)[0] ?? null
}

/**
 * One realistic goal per stat, weakest stat first: a short-term goal asks for a few weeks of work (three points
 * up for a weak stat, two for a strong one), a medium-term one for a few months (ten and five). A stat no
 * realistic step moves gets no goal, so a top card may get none.
 */
export function statGoals(stats: Record<StatKey, Stat>, horizon: Horizon = "medium"): StatGoal[] {
  return (Object.keys(GOAL_LEVERS) as StatKey[])
    .sort((a, b) => stats[a].raw - stats[b].raw)
    .flatMap((key) => goalFor(stats, key, horizon) ?? [])
    .slice(0, HORIZONS[horizon].maxGoals)
}

/**
 * The overall rating once every goal is met; each goal moves a different stat, so they add up. Null when the
 * stored stats don't give the rating or the goals don't move it.
 */
export function goalsOverall(
  stats: Record<StatKey, Stat>,
  ovr: number,
  goals: StatGoal[]
): { from: number; to: number } | null {
  if (computeOvr(stats) !== ovr) return null
  const reached = { ...stats }
  for (const goal of goals) {
    const replayed = replayStat(stats[goal.stat], LEVERS[goal.lever], goal.about)
    if (replayed) reached[goal.stat] = replayed
  }
  const to = computeOvr(reached)
  return to > ovr ? { from: ovr, to } : null
}
