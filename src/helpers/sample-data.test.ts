import { describe, expect, it } from "vitest"

import { SAMPLE_LEAGUE, SAMPLE_PLAYERS } from "@/constants/sample-players.constants"
import { leagueCodeSchema } from "@/schemas/league.schema"
import { listPlayerSchema, usernameSchema } from "@/schemas/player.schema"

import { monthPoints, monthStart } from "@/helpers/league-month"
import {
  sampleLeagueCalendars,
  sampleLeagueRow,
  sampleListPlayers,
  sampleProfile,
  sampleRankBaseline,
  sampleTrends
} from "@/helpers/sample-data"
import { rankChanges } from "@/helpers/scoring/rank-change"

describe("sample data", () => {
  it.each([
    ["sample-icon", "icon"],
    ["sample-gold", "gold"],
    ["sample-silver", "silver"],
    ["sample-bronze", "bronze"]
  ])("scores %s as %s", (login, rarity) => {
    expect(sampleProfile(login)?.player.rarity).toBe(rarity)
  })

  it("verifies exactly one player", () => {
    const verified = sampleListPlayers().filter((player) => player.verified)
    expect(verified.map((player) => player.login)).toEqual(["sample-verified"])
  })

  it("matches the shapes real players have", () => {
    for (const player of sampleListPlayers()) {
      expect(listPlayerSchema.safeParse(player).success).toBe(true)
      expect(usernameSchema.safeParse(player.login).success).toBe(true)
      expect(player.country).toBeDefined()
      expect(player.languages?.length).toBeGreaterThan(0)
    }
  })

  it("finds a profile in any letter case and nobody else", () => {
    expect(sampleProfile("Sample-Icon")?.player.login).toBe("sample-icon")
    expect(sampleProfile("torvalds")).toBeNull()
  })

  it("draws as many weeks as asked", () => {
    expect(sampleTrends(26).get("sample-icon")).toHaveLength(26)
  })

  it("shows every kind of rank change", () => {
    const changes = rankChanges(
      sampleListPlayers().map((player) => player.login),
      sampleRankBaseline()
    )
    expect([...changes.values()]).toEqual(["new", 2, -1, -1, 0])
  })

  it("opens one league with everyone in it", () => {
    expect(leagueCodeSchema.safeParse(SAMPLE_LEAGUE.code).success).toBe(true)
    const row = sampleLeagueRow(SAMPLE_LEAGUE.code)
    expect(row?.members).toHaveLength(SAMPLE_PLAYERS.length)
    expect(sampleLeagueRow("abcdefghjk")).toBeNull()
  })

  it("gives the two months different points", () => {
    const now = new Date()
    const days = sampleLeagueCalendars([1], now).get(1) ?? []
    expect(monthPoints(days, monthStart(now))).not.toEqual(monthPoints(days, monthStart(now, -1)))
  })
})
