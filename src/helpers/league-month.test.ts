import { describe, expect, it } from "vitest"

import {
  champions,
  daysLeft,
  monthDays,
  monthEnd,
  monthPoints,
  monthStart,
  monthTitles,
  rankMembers
} from "@/helpers/league-month"

const at = (value: string) => new Date(value)

describe("months", () => {
  it("starts on the first day in UTC and crosses the year", () => {
    expect(monthStart(at("2026-11-29T23:30:00-05:00"))).toBe("2026-11-01")
    expect(monthStart(at("2026-11-30T23:30:00-05:00"))).toBe("2026-12-01")
    expect(monthStart(at("2027-01-15T00:00:00Z"), -1)).toBe("2026-12-01")
    expect(monthEnd("2026-12-01").toISOString()).toBe("2027-01-01T00:00:00.000Z")
  })

  it("counts the days left, today included", () => {
    expect(daysLeft("2026-11-01", at("2026-11-29T10:00:00Z"))).toBe(2)
    expect(daysLeft("2026-11-01", at("2026-11-30T23:59:00Z"))).toBe(1)
    expect(daysLeft("2026-11-01", at("2026-12-01T00:00:00Z"))).toBe(0)
  })
})

describe("monthPoints", () => {
  it("caps each day and skips other months", () => {
    const days = [
      { date: "2026-10-31", count: 9 },
      { date: "2026-11-01", count: 64 },
      { date: "2026-11-02", count: 3 },
      { date: "2026-11-30", count: 0 }
    ]
    expect(monthPoints(days, "2026-11-01")).toBe(13)
  })
})

describe("rankMembers", () => {
  it("puts whoever scored more in the last 7 days first on equal points, before the card rating", () => {
    const ranked = rankMembers([
      { login: "serdar", points: 190, days: [10, 10, 9], player: { ovrExact: 87.6 } },
      { login: "onur", points: 190, days: [10, 10, 10], player: { ovrExact: 88.2 } },
      { login: "ada", points: 190, days: [10, 10, 10], player: { ovrExact: 80 } }
    ])
    expect(ranked.map((member) => member.login)).toEqual(["ada", "onur", "serdar"])
  })

  it("ranks 1 to N, puts the lower overall first on equal points and unknown points last", () => {
    const member = (login: string, points: number | null, ovrExact: number) => ({
      login,
      points,
      player: { ovrExact }
    })
    const ranked = rankMembers([
      member("c", null, 50),
      member("b", 10, 80),
      member("a", 10, 90),
      member("e", 10, 80),
      member("d", 0, 70)
    ])
    expect(ranked.map(({ login, rank }) => [login, rank])).toEqual([
      ["b", 1],
      ["e", 2],
      ["a", 3],
      ["d", 4],
      ["c", 5]
    ])
  })
})

describe("champions", () => {
  it("names everyone with the top points", () => {
    expect(champions([{ points: 5 }, { points: 5 }, { points: 1 }])).toHaveLength(2)
  })

  it("has none when nobody scored or one person was alone", () => {
    expect(champions([{ points: 0 }, { points: null }])).toEqual([])
    expect(champions([{ points: 50 }])).toEqual([])
  })
})

describe("monthTitles", () => {
  const nameOf = (login: string) => login.toUpperCase()

  it("groups shared titles under their month, newest month first", () => {
    expect(
      monthTitles(
        [
          { month: "2026-12-01", login: "ada" },
          { month: "2027-01-01", login: "bob" },
          { month: "2026-12-01", login: "cem" }
        ],
        nameOf
      )
    ).toEqual([
      { month: "2027-01-01", names: ["BOB"] },
      { month: "2026-12-01", names: ["ADA", "CEM"] }
    ])
  })

  it("leaves out a month whose winners can't be shown any more", () => {
    expect(
      monthTitles(
        [
          { month: "2026-12-01", login: null },
          { month: "2027-01-01", login: "bob" }
        ],
        nameOf
      )
    ).toEqual([{ month: "2027-01-01", names: ["BOB"] }])
  })
})

describe("monthDays", () => {
  it("lists each day so far, capped, with missing days as 0", () => {
    const days = [
      { date: "2026-11-30", count: 5 },
      { date: "2026-12-01", count: 14 },
      { date: "2026-12-03", count: 2 }
    ]
    expect(monthDays(days, "2026-12-01", new Date("2026-12-04T08:00:00Z"))).toEqual([10, 0, 2, 0])
  })

  it("stops at the month's last day", () => {
    expect(monthDays([], "2026-11-01", new Date("2026-12-04T08:00:00Z"))).toHaveLength(30)
  })
})
