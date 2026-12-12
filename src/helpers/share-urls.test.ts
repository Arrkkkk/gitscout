import { afterEach, describe, expect, it, vi } from "vitest"

import { whatsappShareUrl, xIntentUrl } from "@/helpers/share-urls"

describe("xIntentUrl", () => {
  it("fills in only the text when nothing else is given", () => {
    const text = "My card ⭐\n\nhttps://gitscout.io/u/octocat?x=1&y=2"

    expect(xIntentUrl({ text })).toBe(
      `https://twitter.com/intent/tweet?${new URLSearchParams({ text }).toString()}`
    )
  })

  it("matches the duel share link format, byte for byte", () => {
    const text = "octocat 3 - 2 torvalds"
    const pageUrl = "https://gitscout.io/vs?left=octocat&right=torvalds"
    // The format the duel share link used before it moved to a text-only intent.
    const previous = `https://twitter.com/intent/tweet?${new URLSearchParams({ text, url: pageUrl, via: "gitscoutio" }).toString()}`

    expect(xIntentUrl({ text, url: pageUrl, via: "gitscoutio" })).toBe(previous)
  })

  it("leaves out empty url and via parameters", () => {
    const url = new URL(xIntentUrl({ text: "hi", url: "", via: "" }))

    expect(url.searchParams.has("url")).toBe(false)
    expect(url.searchParams.has("via")).toBe(false)
  })
})

describe("whatsappShareUrl", () => {
  const TEXT = "*87 overall* · Full Stack\nhttps://gitscout.io/u/octocat"
  const pointer = (fine: boolean) =>
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(pointer: fine)" && fine
    }))

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("opens wa.me on touch devices, encoding spaces as %20", () => {
    pointer(false)
    const url = whatsappShareUrl(TEXT)
    expect(url.startsWith("https://wa.me/?text=")).toBe(true)
    expect(url).not.toContain("+")
    expect(decodeURIComponent(url.slice("https://wa.me/?text=".length))).toBe(TEXT)
  })

  it("goes straight to WhatsApp Web with a mouse", () => {
    pointer(true)
    const url = new URL(whatsappShareUrl(TEXT))
    expect(url.origin + url.pathname).toBe("https://web.whatsapp.com/send")
    expect(url.searchParams.get("text")).toBe(TEXT)
  })
})
