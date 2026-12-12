import { describe, expect, it } from "vitest"

import type { ListPlayer, RiserEntry } from "@/types/player.types"

import { groupRisers } from "@/features/leaderboard/helpers/riser-groups"

const entry = (login: string, before: number, after: number): RiserEntry => ({
  player: { login } as ListPlayer,
  before,
  after
})

describe("groupRisers", () => {
  it("puts risers in gain sections, highest new rating first, and skips empty ones", () => {
    const groups = groupRisers([
      entry("a", 43, 55),
      entry("b", 57, 59),
      entry("c", 74, 76),
      entry("d", 85, 86)
    ])
    expect(
      groups.map((group) => [group.min, group.max, group.entries.map((e) => e.player.login)])
    ).toEqual([
      [10, null, ["a"]],
      [2, 4, ["c", "b"]],
      [1, 1, ["d"]]
    ])
  })

  it("keeps a gain of exactly 5 in the 5-9 section", () => {
    expect(groupRisers([entry("a", 60, 65)])[0]).toMatchObject({ min: 5, max: 9 })
  })
})
