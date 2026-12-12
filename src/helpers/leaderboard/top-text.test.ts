import { describe, expect, it } from "vitest"

import type { RankedPlayer, Top } from "@/types/player.types"

import {
  topFullTable,
  topIntro,
  topLockedLead,
  topMeta,
  topName,
  topTitle
} from "@/helpers/leaderboard/top-text"

const makePlayer = (login: string): RankedPlayer =>
  ({
    login,
    name: login,
    ovr: 88,
    ovrExact: 88,
    rarity: "gold",
    rank: 1
  }) as RankedPlayer

const countryTop = (unlocked: boolean): Top => ({
  kind: "country",
  country: "TR",
  slug: "turkiye",
  unlocked,
  min: 25,
  total: unlocked ? 120 : 12,
  rarityCounts: { icon: 5, gold: 30, silver: 50, bronze: 35 },
  topPosition: "Backend",
  players: unlocked ? [makePlayer("ada"), makePlayer("linus")] : [makePlayer("ada")]
})

const languageTop = (unlocked: boolean): Top => ({
  kind: "language",
  language: "TypeScript",
  slug: "typescript",
  unlocked,
  min: 25,
  total: unlocked ? 310 : 18,
  rarityCounts: { icon: 10, gold: 90, silver: 120, bronze: 90 },
  topPosition: "Full Stack",
  players: unlocked ? [makePlayer("ada"), makePlayer("linus"), makePlayer("grace")] : []
})

describe("top-text", () => {
  it("resolves country and language display names", () => {
    expect(topName({ kind: "country", country: "TR" })).toBe("Türkiye")
    expect(topName({ kind: "language", language: "TypeScript" })).toBe("TypeScript")
  })

  it("formats titles and intros for unlocked and locked country pages", () => {
    const unlocked = countryTop(true)
    const locked = countryTop(false)

    expect(topTitle(unlocked)).toContain("Top 2")
    expect(topTitle(unlocked)).toContain("Türkiye")
    expect(topTitle(locked)).toBe("Top GitHub developers in Türkiye")

    expect(topIntro(unlocked)).toContain("120")
    expect(topIntro(unlocked)).toContain("Icon")
    expect(topLockedLead(locked)).toContain("25")
    expect(topLockedLead(locked)).toContain("12")
    expect(topFullTable(unlocked)).toBe("Full Türkiye table (120)")
  })

  it("describes a country page that shows everyone without a top-of-total count", () => {
    const all = { ...countryTop(true), total: 2 }

    expect(topMeta(all).description).toBe(
      "All 2 rated developers in Türkiye, ranked by Gitscout rating from public GitHub data."
    )
    expect(topMeta(countryTop(true)).description).toContain("of 120")
  })

  it("formats titles, intros, and metadata for unlocked and locked language pages", () => {
    const unlocked = languageTop(true)
    const locked = languageTop(false)

    expect(topTitle(unlocked)).toBe("Top 3 TypeScript developers")
    expect(topTitle(locked)).toBe("Top TypeScript developers")

    expect(topIntro(unlocked)).toContain("310")
    expect(topIntro(unlocked)).toContain("TypeScript")
    expect(topLockedLead(locked)).toContain("25")
    expect(topLockedLead(locked)).toContain("18")
    expect(topFullTable(unlocked)).toBe("Full TypeScript table (310)")

    expect(topMeta(locked)).toEqual({
      title: "Top TypeScript developers · Gitscout",
      description: topLockedLead(locked)
    })

    const unlockedCountry = countryTop(true)
    expect(topMeta(unlockedCountry)).toEqual({
      title: "Top 2 GitHub developers in Türkiye · Gitscout",
      description:
        "The 2 highest-rated of 120 developers in Türkiye, scored from public GitHub data."
    })
    expect(topMeta(unlocked)).toEqual({
      title: "Top 3 TypeScript developers · Gitscout",
      description:
        "The top TypeScript developers on GitHub: 310 people with at least 20% TypeScript in their repos, ranked by overall rating."
    })
    expect(topMeta(countryTop(false)).title).toBe("Top GitHub developers in Türkiye · Gitscout")
    expect(topMeta(locked).title).toBe("Top TypeScript developers · Gitscout")
  })
})
