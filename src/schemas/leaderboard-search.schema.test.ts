import { describe, expect, it } from "vitest"

import {
  homeSearchSchema,
  LEADERBOARD_MAX_LIMIT,
  LEADERBOARD_PAGE_SIZE,
  leaderboardPageSearchSchema,
  leaderboardSearchDefaults,
  leaderboardSearchSchema
} from "@/schemas/leaderboard-search.schema"

import { LIMIT_MAX, LIMIT_STEP } from "@/helpers/cacheable-page"

describe("leaderboardSearchSchema", () => {
  it("applies defaults and recovers from invalid query parameters", () => {
    expect(leaderboardSearchSchema.parse({})).toEqual(leaderboardSearchDefaults)

    const recovered = leaderboardSearchSchema.parse({
      q: 123,
      verified: "yes",
      sort: "unknown",
      dir: "sideways",
      limit: 5
    })

    expect(recovered).toEqual({
      q: "123",
      verified: undefined,
      sort: "ovr",
      dir: "desc",
      limit: LEADERBOARD_PAGE_SIZE
    })
  })

  it("accepts valid sort, dir, verified, and bounded limit values", () => {
    const parsed = leaderboardSearchSchema.parse({
      q: "ada",
      pos: "frontend",
      rarity: "gold",
      country: "tr",
      program: "star",
      verified: 1,
      sort: "act",
      dir: "asc",
      limit: "200"
    })

    expect(parsed).toEqual({
      q: "ada",
      pos: "frontend",
      rarity: "gold",
      country: "tr",
      program: "star",
      verified: 1,
      sort: "act",
      dir: "asc",
      limit: 200
    })
  })

  it("caps a limit above the maximum", () => {
    expect(leaderboardSearchSchema.parse({ limit: 100_001 }).limit).toBe(LEADERBOARD_MAX_LIMIT)
  })

  it("rounds a limit up to a whole page", () => {
    expect(leaderboardSearchSchema.parse({ limit: 101 }).limit).toBe(200)
    expect(leaderboardSearchSchema.parse({ limit: "250" }).limit).toBe(300)
    expect(leaderboardSearchSchema.parse({ limit: 300 }).limit).toBe(300)
  })

  it("matches the limit the CDN redirect writes", () => {
    expect(LIMIT_STEP).toBe(LEADERBOARD_PAGE_SIZE)
    expect(LIMIT_MAX).toBe(LEADERBOARD_MAX_LIMIT)
  })

  it("falls back when limit is below one page", () => {
    expect(leaderboardSearchSchema.parse({ limit: 5 }).limit).toBe(LEADERBOARD_PAGE_SIZE)
  })
})

describe("homeSearchSchema & leaderboardPageSearchSchema", () => {
  it("parses valid top pool values and ignores invalid ones", () => {
    expect(homeSearchSchema.parse({ top: "world" }).top).toBe("world")
    expect(homeSearchSchema.parse({ top: "invalid" }).top).toBeUndefined()
    expect(leaderboardPageSearchSchema.parse({ top: "tr" }).top).toBe("tr")
    expect(leaderboardPageSearchSchema.parse({ top: 42 }).top).toBeUndefined()
  })
})
