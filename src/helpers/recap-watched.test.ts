import { afterEach, describe, expect, it, vi } from "vitest"

import { hasWatchedRecap, rememberRecapWatched } from "@/helpers/recap-watched"

describe("recap watched", () => {
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it("starts unwatched and remembers a watched story", () => {
    expect(hasWatchedRecap("octocat", 2026)).toBe(false)
    rememberRecapWatched("octocat", 2026)
    expect(hasWatchedRecap("octocat", 2026)).toBe(true)
  })

  it("ignores the case of the login", () => {
    rememberRecapWatched("OctoCat", 2026)
    expect(hasWatchedRecap("octocat", 2026)).toBe(true)
  })

  it("keeps each year and each person apart", () => {
    rememberRecapWatched("octocat", 2025)
    expect(hasWatchedRecap("octocat", 2026)).toBe(false)
    expect(hasWatchedRecap("hubot", 2025)).toBe(false)
  })

  it("reads blocked storage as a first visit", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked")
    })
    expect(hasWatchedRecap("octocat", 2026)).toBe(false)
  })

  it("does not throw when storage refuses the write", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota")
    })
    expect(() => rememberRecapWatched("octocat", 2026)).not.toThrow()
  })
})
