import { describe, expect, it } from "vitest"

import { turkishLocativeAdjective } from "@/features/recaps/helpers/turkish-locative"

describe("turkishLocativeAdjective", () => {
  it.each([
    ["Türkiye", "Türkiye'deki"],
    ["Almanya", "Almanya'daki"],
    ["Hindistan", "Hindistan'daki"],
    ["ABD", "ABD'deki"],
    ["Amerika Birleşik Devletleri", "Amerika Birleşik Devletleri'ndeki"],
    ["Birleşik Krallık", "Birleşik Krallık'taki"],
    ["Mısır", "Mısır'daki"],
    ["Güney Kore", "Güney Kore'deki"],
    ["Azerbaycan", "Azerbaycan'daki"],
    ["Fas", "Fas'taki"]
  ])("puts %s into the locative", (name, expected) => {
    expect(turkishLocativeAdjective(name)).toBe(expected)
  })
})
