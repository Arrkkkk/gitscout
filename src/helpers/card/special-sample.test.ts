import { describe, expect, it } from "vitest"

import type { ListPlayer } from "@/types/player.types"

import { specialSample } from "@/helpers/card/special-sample"

// Selection only looks at login, country and rating.
const player = (login: string, ovr: number, country?: string) =>
  ({ login, ovr, country }) as ListPlayer

const players = [
  player("tr-strong", 88, "TR"),
  player("tr-eighty", 80, "TR"),
  player("tr-weak", 70, "TR"),
  player("us-strong", 91, "US"),
  player("unknown-strong", 85),
  player("de-weak", 75, "DE")
]

describe("special cards sample", () => {
  it("picks a Turkish card above 80 for the Turkish page", () => {
    for (let seed = 0; seed < 20; seed++) {
      expect(specialSample(players, seed, "tr")?.login).toBe("tr-strong")
    }
  })

  it("picks a non-Turkish card above 80 for the English page", () => {
    const picks = new Set(
      Array.from({ length: 50 }, (_item, seed) => specialSample(players, seed, "world")?.login)
    )
    expect([...picks].sort()).toEqual(["unknown-strong", "us-strong"])
  })

  it("gives the same pick for the same seed", () => {
    expect(specialSample(players, 7, "world")).toBe(specialSample(players, 7, "world"))
  })

  it("leaves out the excluded card and returns null when nobody is left", () => {
    expect(specialSample(players, 1, "tr", "tr-strong")).toBeNull()
  })
})
