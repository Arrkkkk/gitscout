import { describe, expect, it } from "vitest"

import { weeklyRisers } from "@/features/scout/helpers/weekly-risers"
import type { ListPlayer } from "@/features/scout/types/player.types"

const player = (login: string) => ({ login, ovr: 70 }) as ListPlayer

const rises = {
  rises: [
    { login: "Ada", before: 60, after: 66 },
    { login: "gone", before: 50, after: 52 },
    { login: "bob", before: 70, after: 71 }
  ],
  takenAt: "2026-12-04T10:00:49.000Z",
  previousAt: "2026-11-27T10:00:49.000Z"
}

describe("weeklyRisers", () => {
  it("joins rises with the list and drops cards no longer on it", () => {
    const result = weeklyRisers(rises, [player("ada"), player("bob")])
    expect(result.entries.map((entry) => [entry.player.login, entry.before, entry.after])).toEqual([
      ["ada", 60, 66],
      ["bob", 70, 71]
    ])
  })

  it("keeps only the biggest gains with a limit", () => {
    const result = weeklyRisers(rises, [player("ada"), player("bob")], 1)
    expect(result.entries).toHaveLength(1)
    expect(result.total).toBe(2)
  })

  it("names the next monthly snapshot after an off-schedule one", () => {
    expect(weeklyRisers(rises, []).nextAt).toBe("2027-01-01T00:00:00.000Z")
  })

  it("has no next date before the first snapshot", () => {
    expect(weeklyRisers({ rises: [], takenAt: null, previousAt: null }, []).nextAt).toBeNull()
  })
})
