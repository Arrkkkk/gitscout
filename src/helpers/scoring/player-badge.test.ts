import { describe, expect, it } from "vitest"

import {
  playerBadgeSize,
  playerBadgeSvg,
  svgDataUri,
  unrankedBadgeSvg
} from "@/helpers/scoring/player-badge"

describe("oyuncu rozeti", () => {
  it("puanı ve nadirlik adını nadirliğin renginde yazar", () => {
    const svg = playerBadgeSvg({ ovr: 82, rarity: "gold" })
    expect(svg).toContain("82 rating · gold")
    expect(svg).toContain('fill="#e6b843"')
  })

  it("kartı olmayanlar için gri rozet üretir", () => {
    const svg = unrankedBadgeSvg()
    expect(svg).toContain("no rating")
    expect(svg).toContain('fill="#6e7681"')
  })

  it("seçilen dilde yazar", () => {
    expect(playerBadgeSvg({ ovr: 82, rarity: "gold", locale: "tr" })).toContain("82 puan · altın")
    expect(unrankedBadgeSvg("tr")).toContain("puan yok")
  })

  it("SVG'yi <img> için veri adresine çevirir", () => {
    const uri = svgDataUri(playerBadgeSvg({ ovr: 94, rarity: "icon" }))
    expect(uri.startsWith("data:image/svg+xml;charset=utf-8,")).toBe(true)
    expect(decodeURIComponent(uri)).toContain("94 rating · icon")
  })

  it.each([
    { ovr: 94, rarity: "icon", locale: "en" },
    { ovr: 82, rarity: "gold", locale: "tr" },
    { ovr: 71, rarity: "silver", locale: "en" },
    { ovr: 58, rarity: "bronze", locale: "tr" }
  ] as const)("sizes the $rarity badge in $locale as its SVG declares", (input) => {
    const { width, height } = playerBadgeSize(input)
    expect(playerBadgeSvg(input)).toContain(`width="${width}" height="${height}"`)
  })
})
