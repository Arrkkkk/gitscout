import { describe, expect, it } from "vitest"

import type { SeasonReport } from "@/types/season.types"

import type { SeasonStorySlide } from "@/helpers/season/season-story"

import { storyScreenColor } from "@/features/recaps/helpers/season-story-color"

const report = { card: { rarity: "gold" } } as unknown as SeasonReport
const color = (slide: unknown) => storyScreenColor(slide as SeasonStorySlide, report)

describe("storyScreenColor", () => {
  it("keeps the card's colour on the screens about the card", () => {
    expect(color({ kind: "open" }).color).toBe("#e9bf55")
    expect(color({ kind: "finale" }).color).toBe("#e9bf55")
  })

  it("takes the colour from what the screen is about", () => {
    expect(color({ kind: "volume" }).color).toBe("#39d353")
    // October is autumn, January winter.
    expect(color({ kind: "month", best: 9 }).color).toBe("#d9622b")
    expect(color({ kind: "month", best: 0 }).color).toBe("#7dd3fc")
    expect(color({ kind: "weekday", best: 6 }).color).not.toBe(
      color({ kind: "weekday", best: 2 }).color
    )
    expect(color({ kind: "career", record: true }).color).toBe("#facc15")
    expect(color({ kind: "languages", languages: [{ name: "TypeScript", share: 1 }] }).color).toBe(
      "#3178c6"
    )
    expect(color({ kind: "place", country: null })).toMatchObject({ color: "#e9bf55", ink: "dark" })
  })

  it("lifts a colour too dark to show on the black frame", () => {
    expect(color({ kind: "languages", languages: [{ name: "Crystal", share: 1 }] }).color).toBe(
      "#6b7280"
    )
  })

  it("sets type light over a dark colour and dark over a light one", () => {
    expect(color({ kind: "rival", rival: { rarity: "gold" } }).ink).toBe("dark")
    expect(color({ kind: "rhythm" }).ink).toBe("dark")
    expect(color({ kind: "languages", languages: [{ name: "Crystal", share: 1 }] }).ink).toBe(
      "light"
    )
  })

  it("lays any country's flag behind its place, with light type", () => {
    for (const country of ["TR", "BR", "JP"]) {
      expect(color({ kind: "place", country })).toMatchObject({
        backdrop: expect.stringContaining(".svg"),
        tone: "flag",
        ink: "light"
      })
    }
  })

  it("keeps the card's colour on the rival screen", () => {
    expect(color({ kind: "rival", rival: { rarity: "silver" } }).color).toBe("#e9bf55")
  })
})
