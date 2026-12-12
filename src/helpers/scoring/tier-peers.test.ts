import { describe, expect, it } from "vitest"

import type { ListPlayer, Position, ScoredPlayer } from "@/types/player.types"

import { peerRange, tierPeers } from "@/helpers/scoring/tier-peers"

type YearSummary = ScoredPlayer["year"]

const year = (prs: number): YearSummary => ({
  commits: prs * 10,
  prs,
  reviews: prs,
  issues: 0,
  activeDays: prs,
  longestStreak: 1
})

const card = (login: string, ovr: number, position: Position, prs: number) =>
  ({ login, ovr, position, year: year(prs) }) as ListPlayer

describe("peerRange", () => {
  it("reaches less far as the rating climbs", () => {
    expect(peerRange(30)).toEqual({ min: 31, max: 51 })
    expect(peerRange(50)).toEqual({ min: 51, max: 65 })
    expect(peerRange(79)).toEqual({ min: 80, max: 85 })
    expect(peerRange(91)).toEqual({ min: 92, max: 94 })
    expect(peerRange(99)).toEqual({ min: 100, max: 100 })
    expect(peerRange(100)).toBeNull()
  })
})

describe("tierPeers", () => {
  const player = { login: "ada", ovr: 79, position: "Frontend" as const, year: year(4) }
  const above = Array.from({ length: 31 }, (_, index) =>
    card(`f${index}`, 80 + (index % 6), "Frontend", index)
  )

  it("compares with the average card a few points above in the same position", () => {
    const result = tierPeers(player, [
      ...above,
      card("top", 95, "Frontend", 999),
      card("low", 70, "Frontend", 0)
    ])
    expect(result).toMatchObject({ min: 80, max: 85, position: "Frontend", count: 31 })
    expect(result?.rows.find((row) => row.key === "prs")).toEqual({
      key: "prs",
      value: 4,
      average: 15
    })
  })

  it("uses every position, then a wider range, when the pool is small", () => {
    expect(tierPeers({ ...player, position: "Mobile" }, above)?.position).toBeNull()
    const few = above.slice(0, 20)
    const wider = Array.from({ length: 10 }, (_, index) => card(`w${index}`, 88, "Frontend", 1))
    expect(tierPeers(player, [...few, ...wider])).toMatchObject({ min: 80, max: 88, count: 30 })
    expect(tierPeers(player, few)).toBeNull()
  })
})
