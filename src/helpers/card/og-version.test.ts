import { describe, expect, it } from "vitest"

import {
  isNewerOgVersion,
  OG_DESIGN_VERSION,
  ogVersion,
  recapOgPath,
  recapOgVersion,
  weekStamp
} from "@/helpers/card/og-version"

describe("ogVersion", () => {
  it("leads with the design version", () => {
    expect(ogVersion(1700000000000)).toBe(`${OG_DESIGN_VERSION}.1700000000000`)
  })

  it("follows the newest stamp", () => {
    expect(ogVersion(10, 30, 20)).toBe(`${OG_DESIGN_VERSION}.30`)
  })
})

describe("weekStamp", () => {
  it("stays the same for seven days, then moves on", () => {
    const week = 7 * 24 * 60 * 60_000
    expect(weekStamp(week * 10)).toBe(10)
    expect(weekStamp(week * 11 - 1)).toBe(10)
    expect(weekStamp(week * 11)).toBe(11)
  })
})

describe("recap preview address", () => {
  it("moves with the card's refresh time, like the profile preview", () => {
    expect(recapOgVersion("2026-12-01T10:00:00.000Z")).toBe(
      ogVersion(Date.parse("2026-12-01T10:00:00.000Z"))
    )
    expect(recapOgPath("omergulcicek")).toBe("/og/recap/omergulcicek")
  })
})

describe("isNewerOgVersion", () => {
  const known = 1_000
  const now = 5_000

  it("ignores a missing or malformed value", () => {
    expect(isNewerOgVersion(null, known, now)).toBe(false)
    for (const value of [
      "",
      "stale",
      `${OG_DESIGN_VERSION}`,
      `${OG_DESIGN_VERSION}.`,
      `${OG_DESIGN_VERSION}.12a`
    ]) {
      expect(isNewerOgVersion(value, known, now)).toBe(false)
    }
    expect(isNewerOgVersion(`${OG_DESIGN_VERSION}.2000.1`, known, now)).toBe(false)
  })

  it("ignores another design version", () => {
    expect(isNewerOgVersion(`${OG_DESIGN_VERSION + 1}.2000`, known, now)).toBe(false)
  })

  it("counts only a stamp after the known one", () => {
    expect(isNewerOgVersion(ogVersion(known), known, now)).toBe(false)
    expect(isNewerOgVersion(ogVersion(500), known, now)).toBe(false)
    expect(isNewerOgVersion(ogVersion(2_000), known, now)).toBe(true)
  })

  it("ignores a stamp from the future", () => {
    expect(isNewerOgVersion(ogVersion(6_000), known, now)).toBe(false)
  })
})
