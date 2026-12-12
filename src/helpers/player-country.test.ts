import { describe, expect, it, vi } from "vitest"

import {
  countPlayerCountries,
  countryName,
  playerCountry,
  playerCountryFilter
} from "@/helpers/player-country"

describe("oyuncu ülkesi", () => {
  it("veritabanındaki ülke GitHub konumunun önüne geçer", () => {
    expect(playerCountry({ login: "fatih", country: "DE", claimedCountry: "TR" })).toBe("TR")
    expect(playerCountry({ login: "octocat", country: "DE", claimedCountry: "JP" })).toBe("JP")
  })

  it("veritabanında ülke yoksa ya da tanınmıyorsa GitHub konumundan çıkarılanı kullanır", () => {
    expect(playerCountry({ login: "octocat", country: "DE" })).toBe("DE")
    expect(playerCountry({ login: "octocat", country: "DE", claimedCountry: null })).toBe("DE")
    expect(playerCountry({ login: "octocat", country: "DE", claimedCountry: "XX" })).toBe("DE")
    expect(playerCountry({ login: "octocat", country: "XX" })).toBeUndefined()
    expect(playerCountry({ login: "octocat" })).toBeUndefined()
  })

  it("ülkesi bilinmeyeni belirsiz sayar", () => {
    expect(playerCountryFilter({ login: "octocat" })).toBe("unknown")
    expect(playerCountryFilter({ login: "fatih", claimedCountry: "TR" })).toBe("TR")
  })

  it("names the countries browsers disagree on without asking Intl", () => {
    const displayNames = vi.spyOn(Intl, "DisplayNames")
    expect((["CN", "HK", "PS"] as const).map((code) => countryName(code, "tr"))).toEqual([
      "Çin",
      "Hong Kong",
      "Filistin"
    ])
    expect((["CN", "HK", "PS"] as const).map((code) => countryName(code, "en"))).toEqual([
      "China",
      "Hong Kong",
      "Palestine"
    ])
    expect(displayNames).not.toHaveBeenCalled()
    displayNames.mockRestore()
  })

  it("ülkeleri sayar, belirsizleri ayrı tutar", () => {
    const players = [
      { login: "fatih", claimedCountry: "TR" },
      { login: "rakyll", country: "US", claimedCountry: "TR" },
      { login: "torvalds", country: "FI" },
      { login: "octocat" }
    ]
    expect(countPlayerCountries(players)).toEqual({
      countries: [
        { country: "TR", count: 2 },
        { country: "FI", count: 1 }
      ],
      unknown: 1
    })
  })
})
