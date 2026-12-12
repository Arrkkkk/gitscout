import { describe, expect, it } from "vitest"

import { siteConfig } from "@/config/site.config"

import { duelShareText } from "@/features/duels/helpers/duel-share-text"

const left = { login: "torvalds", name: "Linus Torvalds" }
const right = { login: "gaearon", name: "dan" }
const won = { score: { left: 4, right: 2 }, winner: "left" as const }
const draw = { score: { left: 3, right: 3 }, winner: null }

/** X counts every link as 23 characters. */
const xLength = (text: string) => text.replace(/https?:\/\/\S+/g, "x".repeat(23)).length

describe("duelShareText", () => {
  it.each(["tr", "en"] as const)(
    "fits the X text in 280 characters and tags the account (%s)",
    (locale) => {
      const text = duelShareText(left, right, won, "x", locale)
      expect(xLength(text)).toBeLessThanOrEqual(280)
      expect(text).toContain(`@${siteConfig.xHandle}`)
      expect(text).toContain("Linus Torvalds 4–2 dan")
    }
  )

  it("names the winner and links the duel in the chosen language", () => {
    const text = duelShareText(left, right, won, "linkedin", "tr")
    expect(text).toContain("Kazanan: Linus Torvalds")
    expect(text).toContain("/tr/vs/torvalds/gaearon")
    expect(text).toContain("#Gitscout")
    expect(text).not.toContain("@")
  })

  it("calls a tie a draw instead of naming a winner", () => {
    const text = duelShareText(left, right, draw, "x", "en")
    expect(text).toContain("3–3")
    expect(text).not.toContain("Winner")
  })

  it("writes the WhatsApp text without emoji, bolding the score and the winner", () => {
    const text = duelShareText(left, right, won, "whatsapp", "tr")
    expect(text).toContain("Linus Torvalds *4–2* dan")
    expect(text).toContain("Kazanan: *Linus Torvalds*")
    expect(text).toContain("/tr/vs/torvalds/gaearon")
    expect(text).not.toContain("@")
    expect(text).not.toMatch(/\p{Extended_Pictographic}/u)
  })

  it("calls a WhatsApp tie a draw without emoji", () => {
    const text = duelShareText(left, right, draw, "whatsapp", "en")
    expect(text).toContain("Linus Torvalds *3–3* dan")
    expect(text).toContain("It's a draw. Rematch needed!")
    expect(text).not.toMatch(/\p{Extended_Pictographic}/u)
  })
})
