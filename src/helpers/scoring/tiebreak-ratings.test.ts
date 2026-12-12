import { describe, expect, it } from "vitest"

import { tiebreakRatings } from "@/helpers/scoring/tiebreak-ratings"

describe("tiebreakRatings", () => {
  it("shows the cards' whole numbers when they already differ", () => {
    expect(tiebreakRatings(89.67, 91.66, "en")).toEqual({ left: "90", right: "92" })
  })

  it("shows two decimals when the whole numbers are equal", () => {
    expect(tiebreakRatings(89.64, 89.71, "en")).toEqual({ left: "89.64", right: "89.71" })
    expect(tiebreakRatings(89.64, 89.71, "tr")).toEqual({ left: "89,64", right: "89,71" })
  })
})
