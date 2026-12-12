import { describe, expect, it } from "vitest"

import type { PlayerFacts, StatKey, StatPartId } from "@/types/player.types"

import { computeStats } from "@/helpers/scoring/compute-stats"

import { STAT_PARTS } from "@/features/players/helpers/stat-parts"

const NOW = new Date("2026-11-24T12:00:00Z")

function makeFacts(overrides: Partial<PlayerFacts> = {}): PlayerFacts {
  return {
    login: "ada",
    name: "Ada",
    avatarUrl: "https://example.com/ada.png",
    bio: null,
    company: null,
    followers: 0,
    createdAt: "2020-01-01T00:00:00Z",
    topOrg: null,
    mergedExternalPrs: 0,
    lastYear: { commits: 0, prs: 0, reviews: 0, issues: 0, restricted: 0 },
    ownedRepos: [],
    activeRepos: [],
    commits: [],
    calendar: [],
    yearly: [],
    ...overrides
  }
}

/** A year of days ending today; `count(i)` gives the contributions of day i, oldest first. */
function calendar(count: (index: number) => number) {
  return Array.from({ length: 365 }, (_, index) => ({
    date: new Date(NOW.getTime() - (364 - index) * 86_400_000).toISOString().slice(0, 10),
    count: count(index)
  }))
}

function ownedRepo(stars: number, forks: number): PlayerFacts["ownedRepos"][number] {
  return {
    name: "app",
    isArchived: false,
    pushedAt: NOW.toISOString(),
    stars,
    forks,
    hasDescription: true,
    hasHomepage: false,
    topicCount: 0,
    license: "MIT",
    readmeBytes: 0,
    languages: []
  }
}

function limit(key: StatKey, id: StatPartId) {
  const part = STAT_PARTS[key].find((item) => item.id === id)
  if (!part) throw new Error(`missing part ${id}`)
  return part
}

/** The points `computeStats` gives a part for the given facts. */
function points(facts: PlayerFacts, key: StatKey, id: StatPartId) {
  return computeStats(facts, NOW)[key].parts.find((part) => part.id === id)?.points ?? Number.NaN
}

describe("STAT_PARTS", () => {
  it("lists the same parts and ceilings computeStats uses", () => {
    const stats = computeStats(makeFacts(), NOW)
    for (const [key, parts] of Object.entries(STAT_PARTS)) {
      expect(parts.map((part) => [part.id, part.max])).toEqual(
        stats[key as StatKey].parts.map((part) => [part.id, part.max])
      )
    }
  })

  it("gives half the points at the half value and all of them at the full value", () => {
    const cases: [StatKey, StatPartId, (value: number) => PlayerFacts][] = [
      ["imp", "imp_stars", (value) => makeFacts({ ownedRepos: [ownedRepo(value, 0)] })],
      ["imp", "imp_forks", (value) => makeFacts({ ownedRepos: [ownedRepo(0, value)] })],
      ["com", "com_followers", (value) => makeFacts({ followers: value })],
      ["rep", "rep_prs", (value) => makeFacts({ mergedExternalPrs: value })],
      [
        "rep",
        "rep_reviews",
        (value) => makeFacts({ yearly: [{ year: 2026, total: 0, reviews: value }] })
      ],
      [
        "exp",
        "exp_lifetime",
        (value) =>
          makeFacts({
            yearly: Array.from({ length: 10 }, (_, index) => ({
              year: 2017 + index,
              total: value / 10
            }))
          })
      ],
      [
        "act",
        "act_contributions",
        (value) =>
          makeFacts({
            calendar: calendar((index) => (index < value % 365 ? 1 : 0) + Math.floor(value / 365))
          })
      ]
    ]
    for (const [key, id, facts] of cases) {
      const part = limit(key, id)
      expect(points(facts(Math.round(part.half)), key, id)).toBeCloseTo(part.max / 2, 0)
      if (id !== "act_contributions") {
        expect(points(facts(part.full), key, id)).toBe(part.max)
      }
    }
  })

  it("matches the streak and active-day parts on a real calendar", () => {
    const streak = limit("con", "con_streak")
    const run = Math.round(streak.half)
    const facts = makeFacts({ calendar: calendar((index) => (index >= 365 - run ? 1 : 0)) })
    expect(points(facts, "con", "con_streak")).toBeCloseTo(streak.max / 2, 0)

    const days = limit("con", "con_days")
    const everyOther = makeFacts({ calendar: calendar((index) => (index % 2 === 0 ? 1 : 0)) })
    expect(points(everyOther, "con", "con_days")).toBeCloseTo(
      (days.max * Math.ceil(365 / 2)) / days.full,
      1
    )
  })
})
