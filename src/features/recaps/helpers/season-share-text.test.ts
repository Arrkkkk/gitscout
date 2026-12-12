import { describe, expect, it } from "vitest"

import { computeSeason } from "@/helpers/season/season"
import type { SeasonStanding } from "@/helpers/season/season"

import { seasonShareText } from "@/features/recaps/helpers/season-share-text"
import type { SeasonShareInput } from "@/features/recaps/helpers/season-share-text"

const days = Array.from({ length: 60 }, (_, index) => ({
  date: new Date(Date.UTC(2025, 0, 1 + index * 5)).toISOString().slice(0, 10),
  count: 3
}))

const standing: SeasonStanding = {
  pool: { scope: "country-position", country: "TR", position: "Frontend" },
  size: 120,
  aheadShare: 0.66
}

const season = computeSeason(
  {
    calendar: days,
    yearly: [
      { year: 2025, total: 180 },
      { year: 2024, total: 90 }
    ]
  },
  2025
)
if (!season) throw new Error("The fixture should make a season")

const input = (final: boolean, voice: SeasonShareInput["voice"] = "own"): SeasonShareInput => ({
  card: { login: "octocat", ovr: 78, rarity: "gold", position: "Frontend" },
  season,
  standing,
  final,
  name: "The Octocat",
  voice
})

describe("seasonShareText", () => {
  it.each(["tr", "en"] as const)(
    "names the person instead of speaking as them when shared by someone else (%s)",
    (locale) => {
      for (const platform of ["x", "linkedin", "whatsapp"] as const) {
        for (const final of [true, false]) {
          const text = seasonShareText(input(final, "neutral"), platform, locale)
          expect(text).toContain("The Octocat")
          expect(text).not.toMatch(/\bmy\b|yılım|kartım/i)
        }
      }
    }
  )

  it("looks back on a closed season and links to that year's report", () => {
    const text = seasonShareText(input(true), "linkedin", "tr")
    expect(text).toContain("GitHub'da 2025 böyle geçti")
    expect(text).toContain("⭐ Kart: 78 · Altın · Frontend")
    expect(text).toContain("📈 Geçen yıla göre %100 artış")
    expect(text).toContain("Türkiye · Frontend içinde üst %34")
    expect(text).toContain("/tr/u/octocat/recap?year=2025")
  })

  it("names the pool in the text's own language", () => {
    expect(seasonShareText(input(true), "linkedin", "en")).toContain(
      "Top 34% in Türkiye · Frontend"
    )
  })

  it("speaks of the running year before it is over", () => {
    expect(seasonShareText(input(false), "x", "en")).toContain("before the year is out")
  })

  it("keeps the X post within 280 characters, the link counted as 23", () => {
    const text = seasonShareText(input(true), "x", "tr")
    const url = text.split("\n").at(-1) ?? ""
    expect(text.length - url.length + 23).toBeLessThanOrEqual(280)
  })

  it("writes the WhatsApp text in bold, without emoji or an account tag", () => {
    const text = seasonShareText(input(true), "whatsapp", "tr")
    expect(text).toContain("GitHub'da 2025 böyle geçti, işte yıl sonu kartım!")
    expect(text).toContain("*78 puan* · Altın · Frontend")
    expect(text).toMatch(/\*\d+\/\d+\* hafta · \*\d+\* katkı/)
    expect(text).not.toContain("@gitscoutio")
    expect(text).not.toMatch(/\p{Extended_Pictographic}/u)
    expect(text.split("\n").at(-1)).toContain("/tr/u/octocat/recap?year=2025")
  })
})
