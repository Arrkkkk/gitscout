import { afterEach, describe, expect, it, vi } from "vitest"

import { prefersReducedMotion, REDUCED_MOTION_QUERY } from "@/helpers/prefers-reduced-motion"

describe("prefersReducedMotion", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it.each([true, false])("follows the visitor's preference (%s)", (reduced) => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: reduced && query === REDUCED_MOTION_QUERY
    }))

    expect(prefersReducedMotion()).toBe(reduced)
  })

  it("is false where matchMedia does not exist", () => {
    vi.stubGlobal("matchMedia", undefined)

    expect(prefersReducedMotion()).toBe(false)
  })
})
