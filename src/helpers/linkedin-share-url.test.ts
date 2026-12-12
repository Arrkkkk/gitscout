import { afterEach, describe, expect, it, vi } from "vitest"

import { linkedInShareUrl, shareOnLinkedIn } from "@/helpers/linkedin-share-url"

describe("linkedInShareUrl", () => {
  it("opens the composer with the whole text, line breaks and link included", () => {
    const text = "My card ⭐\n\nhttps://gitscout.io/u/octocat?x=1&y=2"
    const url = new URL(linkedInShareUrl(text))

    expect(url.origin + url.pathname).toBe("https://www.linkedin.com/feed/")
    expect(url.searchParams.get("shareActive")).toBe("true")
    expect(url.searchParams.get("text")).toBe(text)
  })
})

describe("shareOnLinkedIn", () => {
  const TEXT = "My card\nhttps://gitscout.io/u/octocat"

  const device = (phone: boolean, share?: () => Promise<void>) => {
    vi.stubGlobal("matchMedia", () => ({ matches: phone }))
    const spy = vi.fn(share ?? (() => Promise.resolve()))
    Object.defineProperty(navigator, "share", { configurable: true, value: spy })
    const open = vi.spyOn(window, "open").mockReturnValue(null)
    return { share: spy, open }
  }

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it("opens the composer link on a desktop", async () => {
    const { share, open } = device(false)
    await expect(shareOnLinkedIn(TEXT)).resolves.toBe("opened")
    expect(share).not.toHaveBeenCalled()
    expect(open).toHaveBeenCalledWith(linkedInShareUrl(TEXT), "_blank", "noopener,noreferrer")
  })

  it("hands the text to the phone's share sheet, so LinkedIn's app opens its composer", async () => {
    const { share, open } = device(true)
    await expect(shareOnLinkedIn(TEXT)).resolves.toBe("opened")
    expect(share).toHaveBeenCalledWith({ text: TEXT })
    expect(open).not.toHaveBeenCalled()
  })

  it("does nothing more when the sheet is closed, and falls back to the link when it fails", async () => {
    const closed = device(true, () => Promise.reject(new DOMException("closed", "AbortError")))
    await expect(shareOnLinkedIn(TEXT)).resolves.toBe("cancelled")
    expect(closed.open).not.toHaveBeenCalled()

    vi.restoreAllMocks()
    const failed = device(true, () => Promise.reject(new DOMException("no", "NotAllowedError")))
    await expect(shareOnLinkedIn(TEXT)).resolves.toBe("opened")
    expect(failed.open).toHaveBeenCalledOnce()
  })
})
