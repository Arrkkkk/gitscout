import { describe, expect, it } from "vitest"

import { FRIEND_LEAGUE_HUES } from "@/constants/league.constants"

import { leagueHue } from "@/features/leagues/helpers/league-hue"

describe("leagueHue", () => {
  it("gives a league the same hue every time", () => {
    expect(leagueHue("3f9a0c2b7e1d")).toBe(leagueHue("3f9a0c2b7e1d"))
  })

  it("picks only from the palette", () => {
    for (const key of ["a", "3f9a0c2b7e1d", "ffffffffffff", ""]) {
      expect(FRIEND_LEAGUE_HUES).toContain(leagueHue(key))
    }
  })

  it("spreads different keys over several hues", () => {
    const keys = Array.from({ length: 48 }, (_, index) => index.toString(16).padStart(12, "0"))
    expect(new Set(keys.map(leagueHue)).size).toBeGreaterThan(6)
  })
})
