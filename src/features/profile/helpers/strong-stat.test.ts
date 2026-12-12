import { describe, expect, it } from "vitest"

import type { StatKey } from "@/types/player.types"

import { strongStat } from "@/features/profile/helpers/strong-stat"

const stats = (values: Partial<Record<StatKey, number>>) => {
  const all = { act: 40, imp: 40, com: 40, rep: 40, con: 40, exp: 40, ...values }
  return {
    act: { value: all.act },
    imp: { value: all.imp },
    com: { value: all.com },
    rep: { value: all.rep },
    con: { value: all.con },
    exp: { value: all.exp }
  }
}

describe("strongStat", () => {
  it("gives the best stat that beats the card's tier", () => {
    expect(strongStat(stats({ act: 88 }), "bronze")).toEqual({
      key: "act",
      value: 88,
      rarity: "gold"
    })
    expect(strongStat(stats({ rep: 92 }), "silver")).toEqual({
      key: "rep",
      value: 92,
      rarity: "icon"
    })
  })

  it("stays quiet when no stat beats the card's tier", () => {
    expect(strongStat(stats({ act: 64 }), "bronze")).toBeNull()
    expect(strongStat(stats({ act: 74 }), "silver")).toBeNull()
  })

  it("is only for bronze and silver cards", () => {
    expect(strongStat(stats({ act: 99 }), "gold")).toBeNull()
    expect(strongStat(stats({ act: 99 }), "icon")).toBeNull()
  })

  it("prefers another stat over activity when it is nearly as high in the same tier", () => {
    expect(strongStat(stats({ act: 88, con: 85 }), "bronze")?.key).toBe("con")
    expect(strongStat(stats({ act: 88, con: 84 }), "bronze")?.key).toBe("act")
    expect(strongStat(stats({ act: 76, con: 74 }), "bronze")?.key).toBe("act")
  })

  it("never swaps activity for experience", () => {
    expect(strongStat(stats({ act: 84, exp: 82 }), "bronze")?.key).toBe("act")
    expect(strongStat(stats({ exp: 74 }), "bronze")?.key).toBe("exp")
  })
})
