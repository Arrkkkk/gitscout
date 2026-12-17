import { describe, expect, it, vi } from "vitest"

import { firstTimeThisSession } from "@/lib/analytics"

vi.mock("@/api/site-analytics.functions", () => ({
  recordEvent: vi.fn(() => Promise.resolve())
}))

describe("firstTimeThisSession", () => {
  it("lets an event through once per session for the same key", () => {
    expect(firstTimeThisSession("recap_story:octocat:2026", sessionStorage)).toBe(true)
    expect(firstTimeThisSession("recap_story:octocat:2026", sessionStorage)).toBe(false)
    expect(firstTimeThisSession("recap_story:torvalds:2026", sessionStorage)).toBe(true)
  })

  it("remembers keys sent earlier in the session, as after a reload", () => {
    sessionStorage.setItem("gitscout-events-sent", JSON.stringify(["recap_video:octocat:2026"]))
    expect(firstTimeThisSession("recap_video:octocat:2026", sessionStorage)).toBe(false)
  })

  it("still sends once per page load without storage", () => {
    expect(firstTimeThisSession("recap_finale:octocat:2026", null)).toBe(true)
    expect(firstTimeThisSession("recap_finale:octocat:2026", null)).toBe(false)
  })

  it("sends when storage can't be read, once", () => {
    const broken = {
      getItem: () => {
        throw new Error("blocked")
      },
      setItem: vi.fn()
    } as unknown as Storage
    expect(firstTimeThisSession("recap_image:octocat:2026:page:share_image", broken)).toBe(true)
    expect(firstTimeThisSession("recap_image:octocat:2026:page:share_image", broken)).toBe(false)
  })

  it("sends once and leaves storage alone when it holds something other than a list of keys", () => {
    const foreign = JSON.stringify({ not: "a list" })
    sessionStorage.setItem("gitscout-events-sent", foreign)
    try {
      expect(firstTimeThisSession("recap_story:foreign-value:2026", sessionStorage)).toBe(true)
      expect(firstTimeThisSession("recap_story:foreign-value:2026", sessionStorage)).toBe(false)
      expect(sessionStorage.getItem("gitscout-events-sent")).toBe(foreign)
    } finally {
      sessionStorage.removeItem("gitscout-events-sent")
    }
  })
})

describe("trackRecapEventOnce", () => {
  it("sends nothing for a past year's recap", async () => {
    const { recordEvent } = await import("@/api/site-analytics.functions")
    const { trackRecapEventOnce } = await import("@/lib/analytics")
    vi.mocked(recordEvent).mockClear()
    trackRecapEventOnce(2025, { name: "recap_finale_reached", login: "octocat" })
    expect(recordEvent).not.toHaveBeenCalled()
    trackRecapEventOnce(2026, { name: "recap_finale_reached", login: "octocat" })
    trackRecapEventOnce(2026, { name: "recap_finale_reached", login: "octocat" })
    expect(recordEvent).toHaveBeenCalledOnce()
    expect(recordEvent).toHaveBeenCalledWith({
      data: { name: "recap_finale_reached", login: "octocat", year: 2026 }
    })
  })
})
