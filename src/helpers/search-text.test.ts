import { describe, expect, it } from "vitest"

import { matchesPlayer, matchesText } from "@/helpers/search-text"

describe("matchesPlayer", () => {
  const player = { name: "Yunus Emre GÜRLÜ", login: "yunusemrgrl" }

  it("aksan ve büyük harf fark etmeden ad ya da kullanıcı adında arar", () => {
    expect(matchesPlayer(player, "gurlu")).toBe(true)
    expect(matchesPlayer(player, "@yunusemr")).toBe(true)
    expect(matchesPlayer(player, "bilal")).toBe(false)
  })

  it("boş aramada herkesi gösterir", () => {
    expect(matchesPlayer(player, "  ")).toBe(true)
  })
})

describe("matchesText", () => {
  it("takım adında aksan ve noktasız ı fark etmeden arar", () => {
    expect(matchesText("Beşiktaş", "besik")).toBe(true)
    expect(matchesText("Fenerbahçe", "FENERBAHCE")).toBe(true)
    expect(matchesText("Galatasaray", "trabzon")).toBe(false)
  })
})
