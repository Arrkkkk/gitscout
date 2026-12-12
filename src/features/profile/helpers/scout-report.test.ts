import { describe, expect, it } from "vitest"

import {
  isMostlyPrivate,
  peerGaps,
  privateShare,
  scoutBand,
  teamSplit,
  topShare,
  weeklyPace
} from "@/features/profile/helpers/scout-report"

describe("scoutBand", () => {
  it.each([
    [99, "top"],
    [85, "top"],
    [84, "gold"],
    [75, "gold"],
    [74, "silver"],
    [65, "silver"],
    [64, "bronze"],
    [50, "bronze"],
    [49, "starter"]
  ])("puts %i in the %s band", (ovr, band) => {
    expect(scoutBand(ovr)).toBe(band)
  })
})

describe("topShare", () => {
  it("names the top share only when it stands out", () => {
    expect(topShare({ key: "stars", value: 120, aheadShare: 0.89 })).toBe(11)
    expect(topShare({ key: "stars", value: 120, aheadShare: 0.85 })).toBe(15)
    expect(topShare({ key: "stars", value: 120, aheadShare: 0.999 })).toBe(1)
    // Top 44% is where nearly everyone is.
    expect(topShare({ key: "stars", value: 120, aheadShare: 0.56 })).toBeNull()
    // A zero ties with many others; it isn't a strength.
    expect(topShare({ key: "stars", value: 0, aheadShare: 0.9 })).toBeNull()
    expect(topShare({ key: "stars", value: 5, aheadShare: null })).toBeNull()
    expect(topShare(undefined)).toBeNull()
  })
})

describe("teamSplit", () => {
  const style = { repos: 5, top: null, topCommits: 0, private: 0, capped: false }

  it("leans by the personal notes' cut-offs", () => {
    expect(teamSplit({ ...style, commits: 100, own: 85 })).toEqual({ ownPct: 85, lean: "own" })
    expect(teamSplit({ ...style, commits: 100, own: 20 })).toEqual({ ownPct: 20, lean: "team" })
    expect(teamSplit({ ...style, commits: 100, own: 50 })).toEqual({ ownPct: 50, lean: "mixed" })
  })

  it("says nothing on too few public commits", () => {
    expect(teamSplit({ ...style, commits: 19, own: 19 })).toBeNull()
    expect(teamSplit(undefined)).toBeNull()
  })
})

describe("peerGaps", () => {
  it("lists where near rivals are furthest ahead", () => {
    const peers = {
      min: 80,
      max: 85,
      position: null,
      count: 40,
      rows: [
        { key: "prs" as const, value: 90, average: 100 },
        { key: "reviews" as const, value: 10, average: 120 },
        { key: "commits" as const, value: 900, average: 800 }
      ]
    }
    expect(peerGaps(peers).map((row) => row.key)).toEqual(["reviews", "prs"])
    expect(peerGaps(null)).toEqual([])
  })
})

describe("privateShare", () => {
  const style = { commits: 0, own: 0, repos: 0, top: null, topCommits: 0, capped: false }

  it("is the private share of the year's weekly total, capped at 100", () => {
    expect(privateShare([10, 30], { ...style, private: 10 })).toBe(25)
    expect(privateShare([10], { ...style, private: 40 })).toBe(100)
    expect(privateShare([10], { ...style, private: 0 })).toBeNull()
    expect(privateShare(undefined, { ...style, private: 5 })).toBeNull()
  })

  it("reads half or more as mostly private", () => {
    expect(isMostlyPrivate(50)).toBe(true)
    expect(isMostlyPrivate(49)).toBe(false)
    expect(isMostlyPrivate(null)).toBe(false)
  })
})

describe("weeklyPace", () => {
  it("averages the last 13 full weeks against the rest, leaving out this week", () => {
    const weeks = [
      ...Array.from({ length: 39 }, () => 4),
      ...Array.from({ length: 13 }, () => 6),
      99
    ]
    expect(weeklyPace(weeks)).toEqual({ from: 4, to: 6 })
    expect(weeklyPace(Array.from({ length: 20 }, () => 1))).toBeNull()
    expect(weeklyPace(undefined)).toBeNull()
  })
})
