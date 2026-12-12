import { describe, expect, it } from "vitest"

import type { ListPlayer } from "@/types/player.types"

import { verifiedExamples } from "@/helpers/verified-examples"

const player = (login: string, verified: boolean) => ({ login, verified }) as ListPlayer

const RANKED = [
  ...Array.from({ length: 25 }, (_, index) => player(`v${index}`, true)),
  player("plain", false)
]

describe("verifiedExamples", () => {
  it("picks only verified accounts from the top of the list", () => {
    const logins = verifiedExamples(RANKED, 1, 5).map((entry) => entry.login)
    expect(logins).toHaveLength(5)
    expect(logins).not.toContain("plain")
    // Only the 20 highest-rated verified accounts take turns.
    for (const login of logins) expect(Number(login.slice(1))).toBeLessThan(20)
  })

  it("gives the same row for the same seed and a new one for another seed", () => {
    expect(verifiedExamples(RANKED, 7, 5)).toEqual(verifiedExamples(RANKED, 7, 5))
    expect(verifiedExamples(RANKED, 7, 5)).not.toEqual(verifiedExamples(RANKED, 8, 5))
  })

  it("skips logins that would push the row onto a second line", () => {
    const long = [player("a".repeat(30), true), player("bb", true), player("c".repeat(10), true)]
    const total = (seed: number) =>
      verifiedExamples(long, seed, 5).reduce((sum, entry) => sum + entry.login.length, 0)
    for (const seed of [1, 2, 3, 4]) expect(total(seed)).toBeLessThanOrEqual(32)
  })

  it("leaves out the people already shown on the page, whatever the letter case", () => {
    const logins = verifiedExamples(
      [player("Shown", true), player("other", true)],
      1,
      5,
      new Set(["shown"])
    )
    expect(logins.map((entry) => entry.login)).toEqual(["other"])
  })
})
