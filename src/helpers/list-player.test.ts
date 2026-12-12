import { describe, expect, it } from "vitest"

import type { ListPlayer, ScoredPlayer } from "@/types/player.types"

import { toListPlayer, withLiveEntry } from "@/helpers/list-player"

const stat = (key: string, value: number) => ({
  key,
  value,
  raw: value - 5,
  summary: { key },
  parts: [{ id: `${key}_a`, points: 10, max: 50 }]
})

// Only the fields the conversion touches are filled; the rest should be carried over as is.
const full = {
  login: "ada",
  name: "Ada",
  ovr: 80,
  ovrExact: 80.4,
  rarity: "gold",
  positionBreakdown: { repoCount: 3, pythonAsData: false, roles: [], languages: [] },
  topRepos: [{ name: "x" }],
  archetype: { rarity: "gold", strengths: [], weakness: null },
  badges: [{ id: "polyglot", values: { count: 4 } }],
  stats: { act: stat("act", 90), imp: stat("imp", 70) }
} as unknown as ScoredPlayer

describe("liste oyuncusu", () => {
  it("detay sayfasına özgü alanları atar, statlardan yalnızca görünen puanı bırakır", () => {
    const light = toListPlayer(full)
    expect(light).not.toHaveProperty("positionBreakdown")
    expect(light).not.toHaveProperty("topRepos")
    expect(light).not.toHaveProperty("archetype")
    expect(light.stats).toEqual({ act: { key: "act", value: 90 }, imp: { key: "imp", value: 70 } })
  })

  it("kartta ve listede gereken alanları korur", () => {
    const light = toListPlayer(full)
    expect(light).toMatchObject({ login: "ada", ovr: 80, ovrExact: 80.4, rarity: "gold" })
    expect(light.badges).toEqual(full.badges)
  })
})

describe("withLiveEntry", () => {
  const stale = {
    ...toListPlayer(full),
    login: "Ada",
    country: "US",
    languages: ["TypeScript"]
  } as ListPlayer
  const other = { ...toListPlayer(full), login: "bob", country: "DE" } as ListPlayer
  const live = { ...full, country: "TR" } as ScoredPlayer

  it("replaces the player's stale list entry with the live card", () => {
    const { players, entry } = withLiveEntry([other, stale], live)
    expect(entry?.country).toBe("TR")
    expect(players.map((player) => player.country)).toEqual(["DE", "TR"])
  })

  it("keeps the fields worked out when the list is read", () => {
    expect(withLiveEntry([stale], live).entry?.languages).toEqual(["TypeScript"])
  })

  it("leaves the list alone for a player who isn't in it", () => {
    const list = [other]
    expect(withLiveEntry(list, live)).toEqual({ players: list, entry: undefined })
  })
})
