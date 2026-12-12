import { describe, expect, it } from "vitest"

import { storyScreenFileName } from "@/features/recaps/helpers/story-frame"

describe("storyScreenFileName", () => {
  it("names a saved screen after the player, the year and the screen", () => {
    expect(storyScreenFileName("OmerGulcicek", 2026, "place")).toBe(
      "gitscout-omergulcicek-2026-place.png"
    )
  })
})
