import { describe, expect, it } from "vitest"

import { revealStats } from "@/features/profile/helpers/reveal-stats"

const stats = {
  act: { value: 80 },
  imp: { value: 60 },
  com: { value: 41 },
  rep: { value: 90 },
  con: { value: 0 },
  exp: { value: 100 }
}

describe("revealStats", () => {
  it("starts every stat at zero", () => {
    const shown = revealStats(stats, 0, 75)
    expect(Object.values(shown).map((stat) => stat.value)).toEqual([0, 0, 0, 0, 0, 0])
  })

  it("scales each stat by how far the score has counted", () => {
    const shown = revealStats(stats, 50, 100)
    expect(shown.act.value).toBe(40)
    expect(shown.com.value).toBe(21)
    expect(shown.exp.value).toBe(50)
  })

  it("lands on the real values with the score", () => {
    expect(revealStats(stats, 75, 75)).toEqual(stats)
  })

  it("shows the real values when the score is zero", () => {
    expect(revealStats(stats, 0, 0)).toEqual(stats)
  })

  it("starts from a floor, never above a stat's own value", () => {
    const start = revealStats(stats, 0, 75, { from: 20 })
    expect(Object.values(start).map((stat) => stat.value)).toEqual([20, 20, 20, 20, 0, 20])
    expect(revealStats(stats, 50, 100, { from: 20 }).act.value).toBe(50)
    expect(revealStats(stats, 75, 75, { from: 20 })).toEqual(stats)
  })
})
