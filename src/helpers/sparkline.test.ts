import { describe, expect, it } from "vitest"

import { sparklinePaths } from "@/helpers/sparkline"

const box = { width: 23, height: 13 }

describe("sparklinePaths", () => {
  it("runs left to right, the peak at the top and zero at the bottom", () => {
    expect(sparklinePaths([0, 10, 5], box)).toEqual({
      line: "M1.5 11.5L11.5 1.5L21.5 6.5",
      area: "M1.5 11.5L11.5 1.5L21.5 6.5L21.5 11.5L1.5 11.5Z"
    })
  })

  it("draws nothing without contributions or with a single week", () => {
    expect(sparklinePaths([0, 0, 0], box)).toBeNull()
    expect(sparklinePaths([4], box)).toBeNull()
    expect(sparklinePaths([], box)).toBeNull()
  })
})
