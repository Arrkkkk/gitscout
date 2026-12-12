import { describe, expect, it } from "vitest"

import { toExactDisplayScore } from "@/helpers/scoring/compute-stats"
import { computeRarity } from "@/helpers/scoring/score-player"

import { rarityRawThresholds, rawForRating } from "@/features/profile/helpers/display-curve"

describe("rawForRating", () => {
  it("inverts the display curve", () => {
    for (const rating of [30, 55, 64.5, 70, 74.5, 81, 89.5, 99]) {
      expect(toExactDisplayScore(rawForRating(rating))).toBeCloseTo(rating, 6)
    }
  })
})

describe("rarityRawThresholds", () => {
  it("gives the raw score where each rarity begins", () => {
    for (const { rarity, raw } of rarityRawThresholds()) {
      expect(computeRarity(Math.round(toExactDisplayScore(raw + 0.01)))).toBe(rarity)
      expect(computeRarity(Math.round(toExactDisplayScore(raw - 0.01)))).not.toBe(rarity)
    }
    expect(rarityRawThresholds().map(({ raw }) => Math.round(raw * 10) / 10)).toEqual([
      80.5, 45.8, 31.4
    ])
  })
})
