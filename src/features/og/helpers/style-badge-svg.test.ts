import { describe, expect, it } from "vitest"

import { CREATOR_CARD_BY_ID } from "@/constants/creator-cards.constants"

import { toFallbackCreatorPlayer } from "@/helpers/card/creator-card"

import { legoBadgeSvg, pixelBadgeSvg } from "@/features/og/helpers/style-badge-svg"

const player = {
  ...toFallbackCreatorPlayer(CREATOR_CARD_BY_ID.torvalds),
  name: "Ömer <Gülçiçek>",
  login: "omergulcicek",
  verified: true
}

const avatar = {
  size: 2,
  colors: [
    null,
    [200, 150, 120] as [number, number, number],
    [20, 20, 20] as [number, number, number],
    null
  ]
}

describe("style badges", () => {
  it.each([
    ["pixel", pixelBadgeSvg],
    ["lego", legoBadgeSvg]
  ])("%s rozeti adı kaçışlı yazar, boyutu sabit verir", (_, draw) => {
    const svg = draw({ player, avatar, locale: "tr" })
    expect(svg.startsWith("<svg")).toBe(true)
    expect(svg).toContain('width="240" height="360"')
    expect(svg).toContain("&#60;Gülçiçek&#62;")
    expect(svg).not.toContain("<Gülçiçek>")
  })

  it("fotoğraf okunamazsa da kartı çizer", () => {
    expect(legoBadgeSvg({ player, avatar: null, locale: "en" })).toContain("gitscout.io")
    expect(pixelBadgeSvg({ player, avatar: null, locale: "en" })).toContain("<svg")
  })

  it("bayrağı yalnızca verildiğinde gömer", () => {
    const flag = "data:image/svg+xml,flag"
    expect(legoBadgeSvg({ player, avatar, flag, locale: "en" })).toContain(flag)
    expect(legoBadgeSvg({ player, avatar, locale: "en" })).not.toContain("<image")
  })
})
