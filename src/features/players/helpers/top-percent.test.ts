import { describe, expect, it } from "vitest"

import { topPercent } from "@/features/players/helpers/top-percent"

describe("topPercent", () => {
  it("rounds the share up", () => {
    expect(topPercent(564, 2018)).toBe(28)
    expect(topPercent(913, 3822)).toBe(24)
  })

  it("keeps the very top at 1 and the last place at 100", () => {
    expect(topPercent(1, 3822)).toBe(1)
    expect(topPercent(3822, 3822)).toBe(100)
  })

  it("has no share without a list", () => {
    expect(topPercent(1, 0)).toBe(100)
  })
})
