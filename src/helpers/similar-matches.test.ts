import { describe, expect, it } from "vitest"

import type { ListPlayer, StatKey } from "@/types/player.types"

import { similarMatches, similarMatchesFrom } from "@/helpers/similar-matches"

const STATS: StatKey[] = ["act", "imp", "com", "rep", "con", "exp"]

const player = (login: string, ovrExact: number, country?: string) =>
  ({
    login,
    position: "Frontend",
    ovrExact,
    claimedCountry: country,
    stats: Object.fromEntries(STATS.map((key) => [key, { value: 60 }]))
  }) as unknown as ListPlayer

const TS = [
  ["TypeScript", 0.7],
  ["CSS", 0.3]
] as const
const GO = [["Go", 1]] as const

describe("similarMatches", () => {
  const me = player("me", 70)

  it("ranks people within the window by languages before a point of rating", () => {
    const field = [player("go", 70), player("ts", 72), me]
    const mixes = { me: TS, go: GO, ts: TS }
    const result = similarMatches(me, field, mixes)
    expect(result.map((entry) => entry.player.login)).toEqual(["ts", "go"])
    expect(result[0]?.shared).toEqual(["TypeScript", "CSS"])
    expect(result[0]?.match).toBeGreaterThan(result[1]?.match ?? 1)
  })

  it("falls back to the closest rating, with no match, without language data", () => {
    const field = [player("far", 60), player("near", 71), me]
    expect(similarMatches(me, field, {})).toEqual([
      { player: field[1], shared: [], match: null },
      { player: field[0], shared: [], match: null }
    ])
  })

  it("leaves out other positions and the player", () => {
    const other = { ...player("be", 70), position: "Backend" } as ListPlayer
    const result = similarMatches(me, [other, me, player("ts", 70)], { me: TS, ts: TS })
    expect(result.map((entry) => entry.player.login)).toEqual(["ts"])
  })
})

describe("similarMatchesFrom", () => {
  const me = player("me", 70, "TR")

  it("puts the country first while it matches well", () => {
    const field = [player("a", 70), player("b", 71, "TR"), me]
    const result = similarMatchesFrom(me, field, { me: TS, a: TS, b: TS }, "TR", 2)
    expect(result.map((entry) => entry.player.login)).toEqual(["b", "a"])
  })

  it("gives a weak local match's place to a better one from anywhere", () => {
    const field = [player("a", 70), player("b", 70, "TR"), me]
    const result = similarMatchesFrom(me, field, { me: TS, a: TS, b: GO }, "TR", 2)
    expect(result.map((entry) => entry.player.login)).toEqual(["a", "b"])
  })
})

describe("similarMatches language weight", () => {
  it("scores a close card in other languages at nothing", () => {
    const me = player("me", 70)
    const result = similarMatches(me, [player("go", 70), me], { me: TS, go: GO })
    expect(result[0]?.match).toBe(0)
  })

  it("leaves out people further than eight points unless nobody is closer", () => {
    const me = player("me", 70)
    const far = player("far", 79)
    expect(
      similarMatches(me, [far, player("near", 72), me], { me: TS, far: TS, near: GO }).map(
        (entry) => entry.player.login
      )
    ).toEqual(["near"])
    expect(similarMatches(me, [far, me], { me: TS, far: TS }).map((e) => e.player.login)).toEqual([
      "far"
    ])
  })
})
