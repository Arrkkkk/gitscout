import { describe, expect, it } from "vitest"

import type { ListPlayer, Rarity, StatKey } from "@/types/player.types"

import { cardGaps, cleanMix, seasonMentors } from "@/helpers/season/season-mentors"
import type { LanguageMix } from "@/helpers/season/season-mentors"

const rarityOf = (ovr: number): Rarity =>
  ovr >= 90 ? "icon" : ovr >= 75 ? "gold" : ovr >= 65 ? "silver" : "bronze"

/** A list card with only what the mentor match reads. */
function card(
  login: string,
  ovr: number,
  options: {
    country?: string
    position?: string
    stats?: Partial<Record<StatKey, number>>
    veteran?: boolean
  } = {}
): ListPlayer {
  const values = { act: ovr, imp: ovr, com: ovr, rep: ovr, con: ovr, exp: ovr, ...options.stats }
  return {
    login,
    name: login,
    ovr,
    ovrExact: ovr,
    rarity: rarityOf(ovr),
    position: options.position ?? "Frontend",
    country: options.country,
    badges: options.veteran ? [{ id: "veteran", values: { years: 12 } }] : [],
    stats: Object.fromEntries(
      Object.entries(values).map(([key, value]) => [key, { key, value }])
    ) as ListPlayer["stats"]
  } as unknown as ListPlayer
}

const JS_HEAVY: LanguageMix = [
  ["JavaScript", 0.76],
  ["TypeScript", 0.14],
  ["CSS", 0.1]
]
const JS_WITH_RUST: LanguageMix = [
  ["JavaScript", 0.55],
  ["Rust", 0.12],
  ["TypeScript", 0.1],
  ["Go", 0.08],
  ["CSS", 0.08],
  ["Python", 0.07]
]
const JS_CLOSE: LanguageMix = [
  ["JavaScript", 0.7],
  ["TypeScript", 0.18],
  ["CSS", 0.12]
]

describe("cleanMix", () => {
  it("merges styling into CSS, drops markup and crumbs, and renormalises", () => {
    const mix = cleanMix(
      [
        ["JavaScript", 0.6],
        ["HTML", 0.2],
        ["SCSS", 0.1],
        ["CSS", 0.05],
        ["Ruby", 0.01]
      ],
      "Frontend"
    )
    expect([...mix.keys()]).toEqual(["JavaScript", "CSS"])
    expect(mix.get("JavaScript")).toBeCloseTo(0.8)
  })

  it("keeps infrastructure files for DevOps", () => {
    const mix = cleanMix(
      [
        ["Shell", 0.5],
        ["Go", 0.5]
      ],
      "DevOps"
    )
    expect(mix.has("Shell")).toBe(true)
  })
})

describe("seasonMentors", () => {
  it("matches a mostly-JavaScript developer with JavaScript-heavy people, not one whose second language is Rust", () => {
    const me = card("me", 55)
    const close = [card("close-a", 62), card("close-b", 68), card("close-c", 72)]
    const rust = card("rust", 64)
    const mixes = {
      me: JS_HEAVY,
      rust: JS_WITH_RUST,
      "close-a": JS_CLOSE,
      "close-b": JS_CLOSE,
      "close-c": JS_CLOSE
    }
    const { list } = seasonMentors(me, [me, rust, ...close], mixes)
    const logins = list.map((mentor) => mentor.player.login)
    expect(logins).not.toContain("rust")
    expect(logins.sort()).toEqual(["close-a", "close-b", "close-c"])
    expect(list[0]?.shared).toEqual(["JavaScript", "TypeScript", "CSS"])
  })

  it("never crosses fields, and keeps people a few points ahead", () => {
    const me = card("me", 55)
    const backend = card("backend", 70, { position: "Backend" })
    const level = card("level", 57)
    const ahead = [card("a", 65), card("b", 66)]
    const mixes = { me: JS_HEAVY, backend: JS_CLOSE, level: JS_CLOSE, a: JS_CLOSE, b: JS_CLOSE }
    const logins = seasonMentors(me, [me, backend, level, ...ahead], mixes).list.map(
      (mentor) => mentor.player.login
    )
    expect(logins.sort()).toEqual(["a", "b"])
  })

  it("gives a gold card people strong in all of its gaps, whatever their rating", () => {
    const me = card("me", 83, { stats: { rep: 50, com: 63 } })
    const both = card("both", 83, { stats: { rep: 85, com: 80 } })
    const both2 = card("both-2", 84, { stats: { rep: 82, com: 84 } })
    const repOnly = card("rep-only", 86, { stats: { rep: 90, com: 60 } })
    const mixes = { me: JS_HEAVY, both: JS_CLOSE, "both-2": JS_CLOSE, "rep-only": JS_CLOSE }
    const result = seasonMentors(me, [me, both, both2, repOnly], mixes)
    expect(result.gaps).toEqual(["rep", "com"])
    expect(result.list.map((mentor) => mentor.player.login).sort()).toEqual(["both", "both-2"])
  })

  it("reads a gap at 65 or under, or a little higher when well under the card's own mean", () => {
    const gapped = card("a", 83, { stats: { act: 98, imp: 82, com: 63, rep: 50, con: 94 } })
    const even = card("b", 80)
    expect(cardGaps(gapped)).toEqual(["rep", "com"])
    expect(cardGaps(even)).toEqual([])
  })

  it("leaves the screen out for elite cards, without language data, or with fewer than two matches", () => {
    const elite = card("elite", 88, { stats: { rep: 50 } })
    expect(seasonMentors(elite, [elite], { elite: JS_HEAVY }).list).toEqual([])
    const me = card("me", 55)
    const a = card("a", 65)
    const b = card("b", 66)
    expect(seasonMentors(me, [me, a, b], { a: JS_CLOSE, b: JS_CLOSE }).list).toEqual([])
    expect(seasonMentors(me, [me, a], { me: JS_HEAVY, a: JS_CLOSE }).list).toEqual([])
  })

  it("leaves the screen out for a bronze or silver card on a ten-year-old account, not for a gold one", () => {
    const veteran = card("veteran", 55, { veteran: true })
    const ahead = [card("a", 65), card("b", 66)]
    const mixes = { veteran: JS_HEAVY, a: JS_CLOSE, b: JS_CLOSE }
    expect(seasonMentors(veteran, [veteran, ...ahead], mixes).list).toEqual([])

    const gold = card("gold", 83, { stats: { rep: 50 }, veteran: true })
    const strong = [card("c", 83, { stats: { rep: 85 } }), card("d", 84, { stats: { rep: 88 } })]
    expect(
      seasonMentors(gold, [gold, ...strong], { gold: JS_HEAVY, c: JS_CLOSE, d: JS_CLOSE }).list
    ).toHaveLength(2)
  })

  it("doesn't hand everyone the same people among equally good matches", () => {
    const twins = Array.from({ length: 8 }, (_, index) => card(`twin-${index}`, 64))
    const mixes: Record<string, LanguageMix> = Object.fromEntries(
      twins.map((twin) => [twin.login, JS_CLOSE])
    )
    const picks = new Set(
      ["ali", "ayse", "mehmet", "zeynep", "can", "deniz"].map((login) => {
        const me = card(login, 55)
        return seasonMentors(me, [me, ...twins], { ...mixes, [login]: JS_HEAVY })
          .list.map((mentor) => mentor.player.login)
          .join()
      })
    )
    expect(picks.size).toBeGreaterThan(1)
  })
})
