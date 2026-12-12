import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { computeSeason } from "@/helpers/season/season"

import { RecapShareButton } from "@/features/recaps/components/RecapShareButton"
import type { SeasonShareInput } from "@/features/recaps/helpers/season-share-text"

const trackRecapEventOnce = vi.fn()
vi.mock("@/lib/analytics", () => ({
  trackRecapEventOnce: (...args: unknown[]) => trackRecapEventOnce(...args)
}))

const season = computeSeason({
  calendar: Array.from({ length: 30 }, (_, index) => ({
    date: `2026-03-${String(index + 1).padStart(2, "0")}`,
    count: 5
  })),
  yearly: [{ year: 2026, total: 150 }]
})
if (!season) throw new Error("The fixture should make a season")

const INPUT: SeasonShareInput = {
  card: { login: "octocat", ovr: 78, rarity: "gold", position: "Backend" },
  season,
  standing: { pool: { scope: "all" }, size: 0, aheadShare: 0 },
  final: false,
  name: "The Octocat",
  voice: "own"
}

describe("RecapShareButton", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    trackRecapEventOnce.mockClear()
  })

  it("offers X, LinkedIn, WhatsApp and copy link, like the profile card", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }))
    const user = userEvent.setup()
    render(<RecapShareButton input={INPUT} />)

    await user.click(screen.getByRole("button", { name: "Share" }))
    const list = screen.getByRole("button", { name: "Share on X" }).parentElement
    expect(
      Array.from(list?.querySelectorAll("button") ?? [], (button) => button.textContent)
    ).toEqual(["Share on X", "Share on LinkedIn", "Share on WhatsApp", "Copy link"])
  })

  it("opens WhatsApp with its own bold text and the link", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }))
    const open = vi.spyOn(window, "open").mockReturnValue(null)
    const user = userEvent.setup()
    render(<RecapShareButton input={INPUT} />)

    await user.click(screen.getByRole("button", { name: "Share" }))
    await user.click(screen.getByRole("button", { name: "Share on WhatsApp" }))
    expect(open).toHaveBeenCalledOnce()
    const [url, target, features] = open.mock.calls[0] ?? []
    const shareUrl = new URL(String(url))
    expect(shareUrl.origin + shareUrl.pathname).toBe("https://wa.me/")
    expect(shareUrl.searchParams.get("text")).toContain("/u/octocat/recap")
    expect(shareUrl.searchParams.get("text")).toContain("*78 rating*")
    expect([target, features]).toEqual(["_blank", "noopener,noreferrer"])
    expect(trackRecapEventOnce).toHaveBeenCalledWith(
      season.year,
      { name: "recap_shared", login: "octocat", target: "whatsapp" },
      "whatsapp"
    )
  })

  it("shows the same list on phones instead of the system share sheet", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }))
    const share = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "share", { configurable: true, value: share })
    const user = userEvent.setup()
    render(<RecapShareButton input={INPUT} />)

    await user.click(screen.getByRole("button", { name: "Share" }))
    expect(share).not.toHaveBeenCalled()
    expect(screen.getByRole("button", { name: "Share on WhatsApp" })).toBeTruthy()
  })

  it("copies the recap link", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }))
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined)
    render(<RecapShareButton input={INPUT} />)

    await user.click(screen.getByRole("button", { name: "Share" }))
    await user.click(screen.getByRole("button", { name: "Copy link" }))
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("/u/octocat/recap"))
    expect(trackRecapEventOnce).toHaveBeenCalledWith(
      season.year,
      { name: "recap_shared", login: "octocat", target: "link" },
      "link"
    )
  })

  it("focuses the first choice, and closes on Esc without closing what is around it", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }))
    const user = userEvent.setup()
    const outer = vi.fn()
    render(
      <div onKeyDown={outer}>
        <RecapShareButton input={INPUT} />
      </div>
    )
    const button = screen.getByRole("button", { name: "Share" })
    await user.click(button)
    expect(screen.getByRole("button", { name: "Share on X" })).toHaveFocus()

    fireEvent.keyDown(screen.getByRole("button", { name: "Share on X" }), { key: "Escape" })
    expect(screen.queryByRole("button", { name: "Share on X" })).toBeNull()
    expect(button).toHaveFocus()
    expect(outer).not.toHaveBeenCalled()
  })

  it("opens LinkedIn's composer with the longer text and link filled in", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }))
    const open = vi.spyOn(window, "open").mockReturnValue(null)
    const user = userEvent.setup()
    render(<RecapShareButton input={INPUT} />)

    await user.click(screen.getByRole("button", { name: "Share" }))
    await user.click(screen.getByRole("button", { name: "Share on LinkedIn" }))
    expect(open).toHaveBeenCalledOnce()
    const [url, target, features] = open.mock.calls[0] ?? []
    const shareUrl = new URL(String(url))
    expect(shareUrl.origin + shareUrl.pathname).toBe("https://www.linkedin.com/feed/")
    expect(shareUrl.searchParams.get("shareActive")).toBe("true")
    expect(shareUrl.searchParams.get("text")).toContain("/u/octocat/recap")
    expect([target, features]).toEqual(["_blank", "noopener,noreferrer"])
    expect(trackRecapEventOnce).toHaveBeenCalledWith(
      season.year,
      { name: "recap_shared", login: "octocat", target: "linkedin" },
      "linkedin"
    )
  })

  it("opens X's composer with only the short text, which already carries the link", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }))
    const open = vi.spyOn(window, "open").mockReturnValue(null)
    const user = userEvent.setup()
    render(<RecapShareButton input={INPUT} />)

    await user.click(screen.getByRole("button", { name: "Share" }))
    await user.click(screen.getByRole("button", { name: "Share on X" }))
    expect(open).toHaveBeenCalledOnce()
    const [url, target, features] = open.mock.calls[0] ?? []
    const shareUrl = new URL(String(url))
    expect(shareUrl.origin + shareUrl.pathname).toBe("https://twitter.com/intent/tweet")
    expect(shareUrl.searchParams.get("text")).toContain("/u/octocat/recap")
    expect(shareUrl.searchParams.has("url")).toBe(false)
    expect(shareUrl.searchParams.has("via")).toBe(false)
    expect([target, features]).toEqual(["_blank", "noopener,noreferrer"])
    expect(trackRecapEventOnce).toHaveBeenCalledWith(
      season.year,
      { name: "recap_shared", login: "octocat", target: "x" },
      "x"
    )
  })

  it("stays open when a tap moves focus to nothing or an ancestor, as Safari does, and closes when focus moves out", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }))
    const user = userEvent.setup()
    render(
      <main tabIndex={-1} data-testid="page">
        <RecapShareButton input={INPUT} />
        <button type="button">Outside</button>
      </main>
    )

    await user.click(screen.getByRole("button", { name: "Share" }))
    const first = screen.getByRole("button", { name: "Share on X" })
    fireEvent.blur(first, { relatedTarget: null })
    expect(screen.getByRole("button", { name: "Copy link" })).toBeTruthy()
    fireEvent.blur(first, { relatedTarget: screen.getByTestId("page") })
    expect(screen.getByRole("button", { name: "Copy link" })).toBeTruthy()

    fireEvent.blur(first, { relatedTarget: screen.getByRole("button", { name: "Outside" }) })
    expect(screen.queryByRole("button", { name: "Copy link" })).toBeNull()
  })
})
