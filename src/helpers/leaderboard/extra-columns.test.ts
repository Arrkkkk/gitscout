import { describe, expect, it } from "vitest"

import type { LeaderboardPlayer, ListPlayer } from "@/types/player.types"

import {
  extraColumnValue,
  isDefaultExtraColumns,
  parseExtraColumns,
  serializeExtraColumns,
  showsTrend
} from "@/helpers/leaderboard/extra-columns"

describe("parseExtraColumns", () => {
  it("shows the trend by default, and nothing when the reader turned it off", () => {
    expect(parseExtraColumns({ cols: undefined, sort: "ovr" })).toEqual(["trend"])
    expect(parseExtraColumns({ cols: "none", sort: "ovr" })).toEqual([])
  })

  it("keeps the fixed order and skips unknown or repeated parts", () => {
    expect(parseExtraColumns({ cols: "stars,nope,prs, stars,act", sort: "ovr" })).toEqual([
      "prs",
      "stars"
    ])
  })

  it("stops at three columns", () => {
    expect(parseExtraColumns({ cols: "prs,reviews,issues,stars", sort: "ovr" })).toEqual([
      "prs",
      "reviews",
      "issues"
    ])
  })

  it("always includes the sorted column, even past the limit", () => {
    expect(parseExtraColumns({ cols: undefined, sort: "followers" })).toEqual([
      "followers",
      "trend"
    ])
    expect(parseExtraColumns({ cols: "prs,reviews,issues", sort: "stars" })).toEqual([
      "prs",
      "reviews",
      "stars"
    ])
  })
})

describe("showsTrend", () => {
  it("is on only when the column is shown", () => {
    expect(showsTrend("stars,trend")).toBe(true)
    expect(showsTrend("stars")).toBe(false)
    expect(showsTrend("none")).toBe(false)
    expect(showsTrend(undefined)).toBe(true)
  })
})

describe("old links", () => {
  it("ignores the change, which is no longer an added column", () => {
    expect(parseExtraColumns({ cols: "trend,change", sort: "ovr" })).toEqual(["trend"])
    expect(parseExtraColumns({ cols: "change", sort: "ovr" })).toEqual([])
  })
})

describe("serializeExtraColumns", () => {
  it("drops the parameter for the default and writes an empty choice out", () => {
    expect(serializeExtraColumns(["trend"])).toBeUndefined()
    expect(serializeExtraColumns([])).toBe("none")
    expect(serializeExtraColumns(["prs", "stars"])).toBe("prs,stars")
  })

  it("round-trips through parseExtraColumns", () => {
    for (const columns of [[], ["trend"], ["stars"], ["prs", "trend"]] as const) {
      const cols = serializeExtraColumns(columns)
      expect(parseExtraColumns({ cols, sort: "ovr" })).toEqual(columns)
    }
  })

  it("tells the default apart", () => {
    expect(isDefaultExtraColumns(["trend"])).toBe(true)
    expect(isDefaultExtraColumns([])).toBe(false)
    expect(isDefaultExtraColumns(["prs", "trend"])).toBe(false)
  })
})

describe("extraColumnValue", () => {
  it("reads yearly counts and career totals", () => {
    const player = {
      year: { prs: 12, activeDays: 200 },
      career: { stars: 340 }
    } as ListPlayer
    expect(extraColumnValue(player, "prs")).toBe(12)
    expect(extraColumnValue(player, "activeDays")).toBe(200)
    expect(extraColumnValue(player, "stars")).toBe(340)
  })

  it("counts a player without views as zero", () => {
    expect(extraColumnValue({ views: 12 } as LeaderboardPlayer, "views")).toBe(12)
    expect(extraColumnValue({} as LeaderboardPlayer, "views")).toBe(0)
  })
})
