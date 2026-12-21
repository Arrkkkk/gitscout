import { describe, expect, it } from "vitest"

import { recentPoints } from "@/helpers/league-month"

import {
  activeDays,
  currentStreak,
  gapAbove,
  raceSummary,
  shortNames
} from "@/features/leagues/helpers/league-stats"

const member = (login: string, points: number | null) => ({ login, name: login, points })

describe("activeDays", () => {
  it("counts days with contributions", () => {
    expect(activeDays([0, 3, 10, 0, 1])).toBe(3)
  })
})

describe("currentStreak", () => {
  it("counts back from today", () => {
    expect(currentStreak([2, 0, 1, 4, 5])).toBe(3)
  })

  it("keeps a run that reaches yesterday when today is still empty", () => {
    expect(currentStreak([1, 2, 0])).toBe(2)
  })

  it("is zero after two empty days", () => {
    expect(currentStreak([1, 0, 0])).toBe(0)
    expect(currentStreak([])).toBe(0)
  })
})

describe("recentPoints", () => {
  it("adds up the last seven days", () => {
    expect(recentPoints([10, 1, 1, 1, 1, 1, 1, 1])).toBe(7)
    expect(recentPoints([2, 3])).toBe(5)
  })
})

describe("raceSummary", () => {
  it("names everyone sharing the lead", () => {
    expect(raceSummary([member("a", 190), member("b", 190), member("c", 184)])).toEqual({
      kind: "tie",
      names: ["a", "b"],
      points: 190
    })
  })

  it("gives the leader's margin", () => {
    expect(raceSummary([member("a", 190), member("b", 184)])).toEqual({
      kind: "lead",
      login: "a",
      name: "a",
      gap: 6
    })
  })

  it("waits for two members with points", () => {
    expect(raceSummary([member("a", 40), member("b", 0), member("c", null)])).toBeNull()
  })
})

describe("gapAbove", () => {
  const members = [member("a", 190), member("b", 184), member("c", 184), member("d", null)]

  it("measures the distance to the place above", () => {
    expect(gapAbove(members, "b")).toEqual({ place: 2, name: "a", gap: 6 })
    expect(gapAbove(members, "c")).toEqual({ place: 3, name: "b", gap: 0 })
  })

  it("says nothing to the leader, outsiders or members without points", () => {
    expect(gapAbove(members, "a")).toBeNull()
    expect(gapAbove(members, "x")).toBeNull()
    expect(gapAbove(members, "d")).toBeNull()
  })
})

describe("shortNames", () => {
  it("keeps the first name unless another member shares it", () => {
    const names = shortNames([
      { name: "Serdar Dogruyol - Sedo" },
      { name: "Mert Gör" },
      { name: "Mert Susur" },
      { name: "onuralpszr" }
    ]).map((entry) => entry.name)
    expect(names).toEqual(["Serdar", "Mert Gör", "Mert Susur", "onuralpszr"])
  })
})
