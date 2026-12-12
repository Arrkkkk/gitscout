import { describe, expect, it } from "vitest"

import type { ListPlayer } from "@/types/player.types"

import { seasonFieldRank, seasonLanguageRank, seasonRival } from "@/helpers/season/season-highlight"

const card = (login: string, ovr: number, country?: string, position = "Frontend") =>
  ({ login, ovr, ovrExact: ovr, country, position }) as unknown as ListPlayer

describe("seasonFieldRank", () => {
  // 30 Turkish Frontend developers rated 60-89, so the country has enough of them to rank in.
  const turkish = Array.from({ length: 30 }, (_, index) => card(`tr${index}`, 60 + index, "TR"))

  it("ranks among the field's developers in the player's country, ties sharing a place", () => {
    const me = card("me", 85, "TR")
    const all = [...turkish, me, card("us", 99, "US"), card("be", 95, "TR", "Backend")]
    expect(seasonFieldRank(me, all)).toEqual({
      position: "Frontend",
      rank: 5,
      total: 31,
      country: "TR",
      // The US developer rated 99 is ahead too once the whole field counts.
      world: { rank: 6, total: 32 }
    })
  })

  it("falls back to the whole field when the country has too few developers in it", () => {
    const me = card("me", 85, "IS")
    const all = [...turkish, me, card("is2", 70, "IS")]
    expect(seasonFieldRank(me, all)).toEqual({
      position: "Frontend",
      rank: 5,
      total: 32,
      country: null,
      world: null
    })
  })

  it("ranks without a country among the whole field", () => {
    const me = card("me", 85)
    expect(seasonFieldRank(me, [...turkish, me])).toMatchObject({ country: null, total: 31 })
  })
})

describe("seasonRival", () => {
  const me = card("me", 80, "TR")
  const all = [me, card("trClose", 76, "TR"), card("usCloser", 80.5, "US"), card("de", 79, "DE")]

  it("picks a rival in Türkiye on a Turkish page", () => {
    expect(seasonRival(me, all, {}, "tr")).toEqual({ player: all[1], local: true, match: null })
  })

  it("picks in Türkiye on a Turkish page for players elsewhere or without a country too", () => {
    // In the Turkish pool both are closest to "me", the Turkish 80.
    const de = card("de2", 79, "DE")
    expect(seasonRival(de, [...all, de], {}, "tr")).toEqual({
      player: me,
      local: true,
      match: null
    })
    const nowhere = card("nowhere", 78)
    expect(seasonRival(nowhere, [...all, nowhere], {}, "tr")).toEqual({
      player: me,
      local: true,
      match: null
    })
  })

  it("picks among everyone on an English page", () => {
    expect(seasonRival(me, all, {}, "en")).toMatchObject({ local: false })
    expect(seasonRival(me, all, {}, "en")?.player.login).not.toBe("trClose")
  })

  it("keeps the global pick on an English page, wherever the player is", () => {
    const de = card("de2", 79, "DE")
    expect(seasonRival(de, [...all, de], {}, "en")).toMatchObject({ local: false })
  })

  it("falls back to everyone when Türkiye has nobody else in the field", () => {
    const lonely = card("lonely", 70, "TR", "Data")
    const other = card("dataUs", 71, "US", "Data")
    expect(seasonRival(lonely, [lonely, other], {}, "tr")).toEqual({
      player: other,
      local: false,
      match: null
    })
  })

  it("passes over a weak match in Türkiye for a better one from anywhere", () => {
    const withStats = (player: ListPlayer) =>
      ({
        ...player,
        stats: Object.fromEntries(
          ["act", "imp", "com", "rep", "con", "exp"].map((key) => [key, { value: 60 }])
        )
      }) as unknown as ListPlayer
    const ruby = withStats(card("ruby", 80, "TR"))
    const javaTr = withStats(card("javaTr", 80, "TR"))
    const rubyUs = withStats(card("rubyUs", 81, "US"))
    const mixes = { ruby: [["Ruby", 1]], javaTr: [["Java", 1]], rubyUs: [["Ruby", 1]] } as const
    expect(seasonRival(ruby, [ruby, javaTr, rubyUs], mixes, "tr")).toMatchObject({
      player: rubyUs,
      local: false
    })
    expect(seasonRival(ruby, [ruby, javaTr, rubyUs], mixes, "tr")?.match).toBeGreaterThan(0)
  })
})

describe("seasonFieldRank on a shown tie", () => {
  it("breaks it by the unrounded rating, as the leaderboard does", () => {
    const tied = (login: string, ovrExact: number) =>
      ({ login, ovr: 88, ovrExact, country: "TR", position: "Full Stack" }) as unknown as ListPlayer
    const pool = Array.from({ length: 30 }, (_, index) => ({
      ...tied(`tr${index}`, 70),
      ovr: 70
    }))
    const me = tied("me", 87.7)
    const all = [...pool, tied("a", 88.45), tied("b", 88.38), tied("c", 88.15), me]
    expect(seasonFieldRank(me, all)).toMatchObject({ rank: 4, country: "TR" })
  })
})

describe("seasonLanguageRank", () => {
  const dev = (login: string, ovr: number, languages = ["TypeScript"], country?: string) =>
    ({
      login,
      ovr,
      ovrExact: ovr,
      position: "Frontend",
      languages,
      country
    }) as unknown as ListPlayer
  const others = Array.from({ length: 24 }, (_, index) => dev(`ts${index}`, 60 + index))

  it("ranks among the main language's developers, ties sharing a place", () => {
    const me = dev("me", 80)
    // 81, 82 and 83 are rated higher; the other 80 shares the place.
    expect(seasonLanguageRank(me, [...others, me], null)).toEqual({
      language: "TypeScript",
      rank: 4,
      total: 25,
      country: null
    })
  })

  it("counts the player once even when the cached list doesn't have them yet", () => {
    expect(seasonLanguageRank(dev("me", 80), others, null)).toMatchObject({ total: 25 })
  })

  it("says nothing for too few developers or without a listed language", () => {
    expect(seasonLanguageRank(dev("me", 80), others.slice(0, 5), null)).toBeNull()
    expect(seasonLanguageRank(dev("me", 80, ["HTML"]), others, null)).toBeNull()
  })

  it("counts in the field place's country when it has enough of the language's developers", () => {
    // 20 Turkish developers, all rated below the player, and higher rated ones elsewhere.
    const turkish = Array.from({ length: 20 }, (_, index) =>
      dev(`tr${index}`, 50 + index, undefined, "TR")
    )
    const me = dev("me", 80, undefined, "TR")
    const all = [...turkish, ...others, me]
    expect(seasonLanguageRank(me, all, "TR")).toEqual({
      language: "TypeScript",
      rank: 1,
      total: 21,
      country: "TR"
    })
    // A worldwide field place keeps the language place worldwide too.
    expect(seasonLanguageRank(me, all, null)).toMatchObject({ rank: 4, country: null })
  })

  it("counts among everyone when the country has too few of the language's developers", () => {
    const me = dev("me", 80, undefined, "IS")
    expect(seasonLanguageRank(me, [...others, me], "IS")).toMatchObject({
      rank: 4,
      total: 25,
      country: null
    })
  })
})
