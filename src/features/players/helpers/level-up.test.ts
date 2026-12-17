import { describe, expect, it } from "vitest"

import { higherTier, levelUpFor, parseTier } from "@/features/players/helpers/level-up"

const STATS = { act: 70, imp: 60, com: 55, rep: 50, con: 65, exp: 72 }
const card = (ovr: number, stats: typeof STATS | null = null) => ({ ovr, stats })

describe("levelUpFor", () => {
  it("draws the old card from the last snapshot when it is still in the old tier", () => {
    expect(levelUpFor({ ovr: 66, celebrated: null, history: [card(63, STATS)] })).toEqual({
      from: "bronze",
      to: "silver",
      start: 63,
      stats: STATS
    })
  })

  it("skips a newer round that already reads as the new tier", () => {
    // Rose mid-December, seen only in January: January's round is already gold.
    const history = [card(76, STATS), card(72, { ...STATS, act: 60 })]
    expect(levelUpFor({ ovr: 77, celebrated: "silver", history })).toEqual({
      from: "silver",
      to: "gold",
      start: 72,
      stats: { ...STATS, act: 60 }
    })
  })

  it("leaves the old stats out when the round didn't store them", () => {
    expect(levelUpFor({ ovr: 66, celebrated: null, history: [card(63)] })?.stats).toBeNull()
  })

  it("starts just under the next tier, without stats, when no round was in the old tier", () => {
    expect(levelUpFor({ ovr: 76, celebrated: "bronze", history: [card(70, STATS)] })).toEqual({
      from: "bronze",
      to: "gold",
      start: 62,
      stats: null
    })
  })

  it("shows nothing when the tier is the same or lower", () => {
    expect(levelUpFor({ ovr: 70, celebrated: null, history: [card(66)] })).toBeNull()
    expect(levelUpFor({ ovr: 64, celebrated: "silver", history: [card(66)] })).toBeNull()
  })

  it("shows nothing without a celebrated tier or a snapshot", () => {
    expect(levelUpFor({ ovr: 80, celebrated: null, history: [] })).toBeNull()
  })

  it("doesn't play again for a tier already celebrated, even if the card dipped and came back", () => {
    expect(levelUpFor({ ovr: 65, celebrated: "silver", history: [card(63)] })).toBeNull()
  })

  it("names the stored tier as the start even when two tiers were crossed", () => {
    expect(levelUpFor({ ovr: 91, celebrated: null, history: [card(72)] })).toMatchObject({
      from: "silver",
      to: "icon",
      start: 72
    })
  })
})
describe("higherTier", () => {
  it("keeps the higher tier", () => {
    expect(higherTier("gold", "silver")).toBe("gold")
    expect(higherTier("silver", "gold")).toBe("gold")
    expect(higherTier(null, "bronze")).toBe("bronze")
  })
})

describe("parseTier", () => {
  it("reads only known tiers", () => {
    expect(parseTier("gold")).toBe("gold")
    expect(parseTier("legend")).toBeNull()
    expect(parseTier(null)).toBeNull()
  })
})
