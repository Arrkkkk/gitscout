import { describe, expect, it } from "vitest"

import type { ListPlayer, ScoredPlayer } from "@/types/player.types"
import { LANGUAGE_SLUGS } from "@/constants/language.constants"

import { countryFromSlug } from "@/helpers/leaderboard/country-pages"
import {
  countPlayerLanguages,
  languageFromSlug,
  LANGUAGES,
  listLanguages,
  mainLanguageNames,
  playerLanguages,
  playersByLanguage,
  rankedLanguages,
  shownLanguages
} from "@/helpers/player-language"

const players = [
  { login: "a", languages: ["TypeScript", "HTML", "Go"] },
  { login: "b", languages: ["Go"] },
  { login: "c" }
] as ListPlayer[]

describe("language slugs", () => {
  it("round-trips, whatever the casing", () => {
    for (const language of LANGUAGES) {
      expect(languageFromSlug(LANGUAGE_SLUGS[language])).toBe(language)
    }
    expect(languageFromSlug("CSharp")).toBe("C#")
    expect(languageFromSlug("html")).toBeUndefined()
  })

  it("are unique and never shadowed by a country, since both live under /top", () => {
    expect(new Set(Object.values(LANGUAGE_SLUGS)).size).toBe(LANGUAGES.length)
    for (const slug of Object.values(LANGUAGE_SLUGS)) expect(countryFromSlug(slug)).toBeUndefined()
  })
})

describe("player languages", () => {
  it("keeps only the languages with a big enough share", () => {
    const positionBreakdown: ScoredPlayer["positionBreakdown"] = {
      repoCount: 3,
      pythonAsData: false,
      roles: [],
      languages: [
        { name: "Go", group: "Backend", share: 0.75, repos: 4 },
        { name: "C", group: "Systems", share: 0.2, repos: 1 },
        { name: "HTML", group: "Frontend", share: 0.05, repos: 2 }
      ]
    }
    expect(mainLanguageNames({ positionBreakdown })).toEqual(["Go", "C"])
  })

  it("skips markup and players without languages", () => {
    expect(players.map((player) => playerLanguages(player))).toEqual([
      ["TypeScript", "Go"],
      ["Go"],
      []
    ])
  })

  it("keeps the share order, which differs from the fixed one", () => {
    expect(rankedLanguages({ languages: ["Go", "HTML", "TypeScript"] })).toEqual([
      "Go",
      "TypeScript"
    ])
    expect(rankedLanguages({})).toEqual([])
  })

  it("falls back to the biggest language, which filters and counts ignore", () => {
    const low = { languages: [], topLanguage: "TypeScript" }
    expect(shownLanguages(low)).toEqual(["TypeScript"])
    expect(playerLanguages(low)).toEqual([])
    expect(shownLanguages({ languages: ["Shell", "HTML"] })).toEqual(["Shell", "HTML"])
    expect(shownLanguages({ languages: ["HTML", "Go"] })).toEqual(["Go"])
    expect(shownLanguages({})).toEqual([])
  })

  it("carries the biggest language only when none has a big enough share", () => {
    const breakdown = (...shares: [string, number][]) => ({
      positionBreakdown: {
        repoCount: 1,
        pythonAsData: false,
        roles: [],
        languages: shares.map(([name, share]) => ({ name, group: null, share, repos: 1 }))
      }
    })
    expect(listLanguages(breakdown(["Go", 0.19], ["C", 0.1]))).toEqual({
      languages: [],
      topLanguage: "Go"
    })
    expect(listLanguages(breakdown(["Go", 0.2]))).toEqual({ languages: ["Go"] })
    expect(listLanguages(breakdown())).toEqual({ languages: [] })
  })

  it("groups in list order and counts the biggest first", () => {
    expect(
      playersByLanguage(players)
        .get("Go")
        ?.map((player) => player.login)
    ).toEqual(["a", "b"])
    expect(countPlayerLanguages(players)).toEqual([
      { language: "Go", count: 2 },
      { language: "TypeScript", count: 1 }
    ])
  })
})
