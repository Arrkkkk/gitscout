import { describe, expect, it } from "vitest"

import { leagueCodeSchema, leagueNameSchema } from "@/schemas/league.schema"

describe("leagueNameSchema", () => {
  it("tidies spaces and accepts any language", () => {
    expect(leagueNameSchema.parse("  Ofis   Ligi ")).toBe("Ofis Ligi")
    expect(leagueNameSchema.parse("Şirket 🏆")).toBe("Şirket 🏆")
  })

  it("rejects names that are too short, too long or hide control characters", () => {
    for (const name of [" a ", "x".repeat(31), "a\u0000b", "a\u202Eb"]) {
      expect(leagueNameSchema.safeParse(name).success).toBe(false)
    }
  })
})

describe("leagueCodeSchema", () => {
  it("accepts only well-formed codes", () => {
    expect(leagueCodeSchema.safeParse("abcdefgh23").success).toBe(true)
    for (const code of ["abcdefgh2", "ABCDEFGH23", "abcdefgh1o", "abcdefgh23/"]) {
      expect(leagueCodeSchema.safeParse(code).success).toBe(false)
    }
  })
})
