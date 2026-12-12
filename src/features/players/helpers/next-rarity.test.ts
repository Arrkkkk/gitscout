import { describe, expect, it } from "vitest"

import { nextRarity } from "@/features/players/helpers/next-rarity"

describe("nextRarity", () => {
  it("gives the next tier within three points", () => {
    expect(nextRarity(62)).toEqual({ rarity: "silver", min: 65, left: 3 })
    expect(nextRarity(74)).toEqual({ rarity: "gold", min: 75, left: 1 })
    expect(nextRarity(88)).toEqual({ rarity: "icon", min: 90, left: 2 })
  })

  it("stays quiet when the next tier is far", () => {
    expect(nextRarity(61)).toBeNull()
    expect(nextRarity(65)).toBeNull()
  })

  it("has nothing above the top tier", () => {
    expect(nextRarity(90)).toBeNull()
    expect(nextRarity(99)).toBeNull()
  })
})
