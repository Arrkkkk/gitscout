import { describe, expect, it } from "vitest"

import type { PlayerDetail } from "@/types/player.types"
import { siteConfig } from "@/config/site.config"

import { shareText } from "@/features/players/helpers/share-text"

const player = {
  login: "octocat",
  name: "The Octocat",
  ovr: 87,
  rarity: "gold",
  position: "Full Stack",
  title: { stat: "imp", rarity: "gold", variant: 0 },
  ranking: { overall: 1234, total: 56789, inPosition: 1, positionTotal: 1, inCountry: null },
  archetype: { rarity: "gold", strengths: ["com"], growth: [] },
  badges: [{ id: "night-owl", values: {} }],
  stats: {
    act: { value: 40, summary: { key: "act", contributions: 120 } },
    imp: { value: 40 },
    rep: { value: 40 },
    con: { value: 40 },
    exp: { value: 40 },
    com: { key: "com", value: 90, raw: 90, summary: { key: "com", followers: 4321 }, parts: [] }
  }
} as unknown as PlayerDetail

/** X counts every link as 23 characters. */
const xLength = (text: string) => text.replace(/https?:\/\/\S+/g, "x".repeat(23)).length

describe("shareText", () => {
  it("opens with the tier move when the owner shares a level-up, within X's limit", () => {
    const levelUp = { from: "silver", to: "gold" } as const
    const x = shareText(player, "x", "tr", "own", levelUp)
    expect(x).toContain("Gümüş seviyesinden Altın seviyesine çıktı")
    expect(xLength(x)).toBeLessThanOrEqual(280)
    expect(shareText(player, "linkedin", "en", "own", levelUp)).toMatch(
      /^My GitHub card moved up from Silver to Gold/
    )
  })

  it.each(["tr", "en"] as const)(
    "names the person instead of speaking as them when shared by someone else (%s)",
    (locale) => {
      for (const platform of ["x", "linkedin", "whatsapp"] as const) {
        const text = shareText(player, platform, locale, "neutral")
        expect(text).toContain("The Octocat")
        expect(text).not.toMatch(/\bmy\b|profilimi/i)
      }
    }
  )

  it.each(["tr", "en"] as const)("X metni uzun bir adla da 280 karaktere sığar (%s)", (locale) => {
    const long = { ...player, name: "A".repeat(39) }
    expect(xLength(shareText(long, "x", locale, "neutral"))).toBeLessThanOrEqual(280)
  })

  it.each(["tr", "en"] as const)("X metni 280 karaktere sığar (%s)", (locale) => {
    const text = shareText(player, "x", locale)
    expect(xLength(text)).toBeLessThanOrEqual(280)
    expect(text).toContain("87")
    expect(text).toContain(`@${siteConfig.xHandle}`)
  })

  it.each(["tr", "en"] as const)("WhatsApp metni emojisiz, kalın ve etiketsiz (%s)", (locale) => {
    const text = shareText(player, "whatsapp", locale)
    expect(text).not.toMatch(/\p{Extended_Pictographic}/u)
    expect(text).not.toContain("@")
    expect(text).toContain("*87 ")
    expect(text).toMatch(/\*#1[.,]234\*/)
    expect(text).toContain(`/${locale === "tr" ? "tr/" : ""}u/octocat`)
  })

  it("seçilen dilde yazar ve o dilin linkini koyar", () => {
    expect(shareText(player, "linkedin", "tr")).toContain("/tr/u/octocat")
    expect(shareText(player, "linkedin", "tr")).toContain("Rol: Full Stack")
    expect(shareText(player, "linkedin", "en")).toContain("Role: Full Stack")
  })

  it("LinkedIn metnine scout notunun ilk maddesini seçilen dilde koyar", () => {
    expect(shareText(player, "linkedin", "tr")).toContain(`Scout notu: "4.321 takipçi`)
    expect(shareText(player, "linkedin", "en")).toContain(`Scout note: "4,321 followers`)
  })

  it.each(["tr", "en"] as const)(
    "adds a bronze card's strong stat, X still fits (%s)",
    (locale) => {
      const bronze = { ...player, rarity: "bronze" } as PlayerDetail
      const text = shareText(bronze, "x", locale)
      expect(text).toContain(
        locale === "tr" ? "Topluluk İkon seviyesinde: 90" : "Community at Icon level: 90"
      )
      expect(xLength(text)).toBeLessThanOrEqual(280)
      expect(shareText(bronze, "linkedin", locale)).toContain("💪")
      expect(shareText(player, "x", locale)).not.toContain("💪")
    }
  )

  it("güçlü yanı olmayan kartta not satırını ve fazladan boşluğu atlar", () => {
    const plain = { ...player, archetype: { rarity: "bronze", strengths: [], growth: ["act"] } }
    const text = shareText(plain as PlayerDetail, "linkedin", "tr")
    expect(text).not.toContain("Scout notu")
    expect(text).toContain("🏅")
    expect(text).not.toContain("\n\n\n")
  })
})
