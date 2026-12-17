import { describe, expect, it } from "vitest"

import type { ListPlayer } from "@/types/player.types"

import { codeBadgeSvg, codeDialect, unrankedCodeBadgeSvg } from "@/helpers/card/code-badge-svg"
import { titleText } from "@/helpers/player-text"

const stat = (key: string, value: number) => ({ key, value })

const PLAYER = {
  login: "octocat",
  name: 'The <Octo> & "Cat"',
  position: "Backend",
  ovr: 88,
  rarity: "gold",
  title: { stat: "act", rarity: "gold", variant: 0 },
  stats: {
    act: stat("act", 91),
    imp: stat("imp", 85),
    com: stat("com", 82),
    rep: stat("rep", 84),
    con: stat("con", 86),
    exp: stat("exp", 80)
  }
} as unknown as ListPlayer

describe("codeBadgeSvg", () => {
  it("adı XML için kaçırır ve puanları yazar", () => {
    const svg = codeBadgeSvg(PLAYER)
    expect(svg).not.toContain("<Octo>")
    expect(svg).toContain("&#60;Octo&#62; &#38; &#34;Cat&#34;")
    expect(svg).toContain(">88<")
    expect(svg).toContain(">91<")
    expect(svg).toContain(">act<")
  })

  it("istatistik adlarını her dilde İngilizce kısaltmayla yazar, yorumları rozet diliyle", () => {
    const svg = codeBadgeSvg(PLAYER, { locale: "tr" })
    expect(svg).toContain(">imp<")
    expect(svg).not.toContain(">ist<")
    // The rarity is only in the accessible title, never written on the badge.
    expect(svg).toContain("altın")
    expect(svg).not.toMatch(/\/\/ altın|# altın/u)
  })

  it("unvanı alt çubukta dal adının yerine yazar, sağda yalnızca site kalır", () => {
    const svg = codeBadgeSvg(PLAYER, { locale: "tr" })
    const title = titleText(PLAYER.title, "tr")
    expect(svg).toContain(`>${title}</text>`)
    expect(svg).not.toContain(`// ${title}`)
    expect(svg).not.toContain(">main<")
    expect(svg).toContain(">gitscout.io</text>")
  })

  it("genel puanı rating anahtarıyla yazar", () => {
    const svg = codeBadgeSvg(PLAYER)
    expect(svg).toContain(">rating<")
    expect(svg).not.toContain(">ovr<")
  })

  it("uzun adı üç noktayla kısaltır", () => {
    const svg = codeBadgeSvg({ ...PLAYER, name: "A".repeat(80) })
    expect(svg).toContain("A…")
    expect(svg).not.toContain("A".repeat(40))
  })

  it("full boyda aynı çizimi büyütür", () => {
    expect(codeBadgeSvg(PLAYER)).toMatch(/^<svg [^>]*width="360"/)
    expect(codeBadgeSvg(PLAYER, { size: "full" })).toMatch(/^<svg [^>]*width="480"/)
  })

  it("kartı olmayan kullanıcı için null yazar", () => {
    expect(unrankedCodeBadgeSvg({ locale: "tr" })).toContain("puan yok")
  })

  it("en çok kullanılan dile göre yazar, bilinmeyen dilde TypeScript'e döner", () => {
    const ruby = codeBadgeSvg({ ...PLAYER, languages: ["Ruby"] })
    expect(ruby).toContain("octocat.rb")
    expect(ruby).toContain("freeze")
    expect(ruby).not.toContain("# gold")

    const go = codeBadgeSvg({ ...PLAYER, topLanguage: "Go" })
    expect(go).toContain(">Name<")
    expect(go).toContain(">Act<")

    expect(codeDialect({ languages: ["Haskell"] }).ext).toBe("ts")
    expect(codeDialect({}).ext).toBe("ts")
    expect(codeDialect({ topLanguage: "Jupyter Notebook" }).ext).toBe("py")
  })

  it("profil kartında dili dil dağılımından okur", () => {
    const svg = codeBadgeSvg({
      ...PLAYER,
      languages: undefined,
      positionBreakdown: {
        repoCount: 3,
        pythonAsData: false,
        roles: [],
        languages: [{ name: "Ruby", group: "Backend", share: 0.7, repos: 3 }]
      }
    })
    expect(svg).toContain(">RB<")
  })

  it("her dilde satırlar çizim genişliğine sığar", () => {
    for (const language of ["Java", "PHP", "C#", "Kotlin", "Swift", "Dart", "C++", "Python"]) {
      const svg = codeBadgeSvg({ ...PLAYER, name: "N".repeat(80), languages: [language] })
      const lines = [...svg.matchAll(/xml:space="preserve"[^>]*>(.*?)<\/text>/g)].map((match) =>
        (match[1] ?? "").replace(/<[^>]+>/g, "").replace(/&#\d+;/g, "x")
      )
      for (const line of lines) expect(Array.from(line).length).toBeLessThanOrEqual(42)
    }
  })
})
