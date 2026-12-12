import { describe, expect, it } from "vitest"

import type { Stat, StatKey, StatPart, StatSummary } from "@/types/player.types"

import { PART_SCORERS, withPartCount } from "@/helpers/scoring/compute-stats"
import { computeOvr } from "@/helpers/scoring/score-player"

import { nextRarity } from "@/features/players/helpers/next-rarity"
import {
  goalsOverall,
  roundUpAbout,
  statGoals,
  tierPaths
} from "@/features/players/helpers/scout-goals"

function stat(summary: StatSummary, parts: StatPart[]): Stat {
  const raw = Math.min(
    100,
    parts.reduce((sum, item) => sum + item.points, 0)
  )
  return { key: summary.key, value: Math.round(raw), raw, summary, parts }
}

/** A card built from counts through the real part scorers, so a replay starts from the same score. */
function cardStats(counts: {
  contributions: number
  stars: number
  followers: number
  prs: number
  reviews: number
  days: number
  extra: number
}): Record<StatKey, Stat> {
  const fixed = (id: StatPart["id"], points: number): StatPart => ({ id, points, max: 100 })
  const stats: Record<StatKey, Stat> = {
    act: stat({ key: "act", contributions: counts.contributions }, [
      PART_SCORERS.act_contributions(counts.contributions)
    ]),
    imp: stat({ key: "imp", stars: counts.stars, forks: 0 }, [
      PART_SCORERS.imp_stars(counts.stars),
      fixed("imp_forks", counts.extra / 4)
    ]),
    com: stat({ key: "com", followers: counts.followers }, [
      PART_SCORERS.com_followers(counts.followers)
    ]),
    rep: stat({ key: "rep", prs: counts.prs, reviews: counts.reviews }, [
      PART_SCORERS.rep_prs(counts.prs),
      PART_SCORERS.rep_reviews(counts.reviews)
    ]),
    con: stat({ key: "con", days: counts.days, streak: 10 }, [
      PART_SCORERS.con_days(counts.days),
      fixed("con_streak", counts.extra / 2),
      fixed("con_years", counts.extra / 2)
    ]),
    exp: stat({ key: "exp", years: 5, contributions: 3000 }, [fixed("exp_years", counts.extra * 2)])
  }
  // The card shows curved values; give the stats the same through the real rebuild.
  return Object.fromEntries(
    Object.entries(stats).map(([key, value]) => [
      key,
      value.parts[0] && value.parts[0].id in PART_SCORERS
        ? withPartCount(value, value.parts[0].id as keyof typeof PART_SCORERS, countOf(value))
        : value
    ])
  ) as Record<StatKey, Stat>
}

function countOf(value: Stat): number {
  const s = value.summary
  if (s.key === "act") return s.contributions
  if (s.key === "imp") return s.stars
  if (s.key === "com") return s.followers
  if (s.key === "rep") return s.prs
  if (s.key === "con") return s.days
  return 0
}

describe("roundUpAbout", () => {
  it("rounds up to a coarse step, never down", () => {
    expect(roundUpAbout(1)).toBe(5)
    expect(roundUpAbout(9)).toBe(10)
    expect(roundUpAbout(12)).toBe(20)
    expect(roundUpAbout(101)).toBe(150)
    expect(roundUpAbout(1_001)).toBe(1_500)
    expect(roundUpAbout(12_345)).toBe(13_000)
  })
})

const grid = () =>
  [100, 800, 3000].flatMap((contributions) =>
    [5, 200, 4000].flatMap((stars) =>
      [10, 300].flatMap((followers) =>
        [0, 12, 150].flatMap((prs) =>
          [40, 120, 300].flatMap((days) =>
            [10, 30].map((extra) =>
              cardStats({ contributions, stars, followers, prs, reviews: 50, days, extra })
            )
          )
        )
      )
    )
  )

describe("tierPaths", () => {
  it("gives only amounts that reach the next tier, each on its own", () => {
    let checked = 0
    for (const stats of grid()) {
      const ovr = computeOvr(stats)
      const result = tierPaths(stats, ovr)
      if (!result) continue
      expect(result.to).toBe(nextRarity(ovr)?.min)
      for (const path of result.paths) {
        const key =
          path.lever === "prs" || path.lever === "reviews"
            ? "rep"
            : path.lever === "stars"
              ? "imp"
              : "com"
        const part =
          path.lever === "prs"
            ? "rep_prs"
            : path.lever === "reviews"
              ? "rep_reviews"
              : path.lever === "stars"
                ? "imp_stars"
                : "com_followers"
        const s = stats[key].summary
        const count =
          s.key === "rep"
            ? path.lever === "prs"
              ? s.prs
              : s.reviews
            : s.key === "imp"
              ? s.stars
              : s.key === "com"
                ? s.followers
                : 0
        const replayed = withPartCount(stats[key], part, count + path.about)
        expect(computeOvr({ ...stats, [key]: replayed })).toBeGreaterThanOrEqual(result.to)
        expect(path.about).toBeLessThanOrEqual(LIMITS[path.lever]?.(count) ?? 0)
        checked += 1
      }
    }
    expect(checked).toBeGreaterThan(10)
  })

  it("stays quiet when the stats don't give the rating", () => {
    const stats = grid()[0] as Record<StatKey, Stat>
    expect(tierPaths(stats, computeOvr(stats) + 7)).toBeNull()
  })
})

/** The realistic limits, restated so a change to them is a deliberate one. */
const LIMITS: Record<string, (count: number) => number> = {
  prs: () => 50,
  reviews: () => 100,
  contributions: (count) => Math.max(300, Math.round(count * 0.3)),
  days: () => 60,
  stars: (count) => Math.max(50, Math.round(count * 0.1)),
  followers: (count) => Math.max(50, Math.round(count * 0.1))
}

function countFor(stats: Record<StatKey, Stat>, lever: string): number {
  const all = {
    ...stats.act.summary,
    ...stats.imp.summary,
    ...stats.com.summary,
    ...stats.rep.summary,
    ...stats.con.summary
  } as unknown as Record<string, number>
  return lever === "prs" ? (all.prs ?? 0) : (all[lever] ?? 0)
}

describe("statGoals", () => {
  it("asks only for realistic amounts, and all of them together lift the rating", () => {
    let checked = 0
    for (const stats of grid()) {
      const ovr = computeOvr(stats)
      const goals = statGoals(stats)
      const overall = goalsOverall(stats, ovr, goals)
      if (overall) expect(overall.to).toBeGreaterThan(ovr)
      for (const goal of goals) {
        expect(goal.stat).not.toBe("exp")
        expect(goal.to - goal.from).toBeGreaterThanOrEqual(2)
        expect(goal.to).toBeLessThanOrEqual(
          goal.from < 70 ? Math.max(70, goal.from + 10) : goal.from + 6
        )
        expect(goal.about).toBeLessThanOrEqual(
          LIMITS[goal.lever]?.(countFor(stats, goal.lever)) ?? 0
        )
        checked += 1
      }
    }
    expect(checked).toBeGreaterThan(20)
  })

  it("never asks for more active days than a year holds", () => {
    for (const stats of grid()) {
      const goal = statGoals(stats).find((item) => item.lever === "days")
      const summary = stats.con.summary
      if (goal && summary.key === "con") expect(summary.days + goal.about).toBeLessThanOrEqual(365)
    }
  })
})
