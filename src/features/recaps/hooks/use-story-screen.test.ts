import { act, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { useStoryScreen } from "@/features/recaps/hooks/use-story-screen"

const toCanvas = vi.fn()
vi.mock("html-to-image", () => ({
  toCanvas: (...args: unknown[]) => toCanvas(...args),
  getFontEmbedCSS: () => Promise.resolve("")
}))

/** Puts a still copy where the hook looks for it, as the story does while saving. */
function withStill(hook: { current: ReturnType<typeof useStoryScreen> }) {
  const root = document.createElement("div")
  root.append(document.createElement("div"))
  hook.current.stillRef.current = root
}

describe("useStoryScreen", () => {
  // jsdom has no font loading; the fonts are simply ready.
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { ready: Promise.resolve() }
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    toCanvas.mockReset()
  })

  it("downloads the screen as a PNG named after it", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }))
    const canvas = document.createElement("canvas")
    canvas.toBlob = (callback) => callback(new Blob(["png"], { type: "image/png" }))
    toCanvas.mockResolvedValue(canvas)
    const clicks: string[] = []
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      clicks.push(this.download)
    })
    vi.stubGlobal("URL", { ...URL, createObjectURL: () => "blob:x", revokeObjectURL: vi.fn() })

    const { result } = renderHook(() =>
      useStoryScreen({ login: "Octocat", year: 2026, current: 3 })
    )
    withStill(result)
    await act(() => result.current.save(3, "languages"))

    expect(clicks).toEqual(["gitscout-octocat-2026-languages.png"])
    expect(result.current.failed).toBe(false)
    expect(result.current.capturing).toBeNull()
  })

  it("says so when the screen can't be drawn, and lets the story go on", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }))
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    toCanvas.mockRejectedValue(new Error("no canvas"))

    const { result } = renderHook(() =>
      useStoryScreen({ login: "octocat", year: 2026, current: 0 })
    )
    withStill(result)
    await act(() => result.current.save(0, "open"))

    expect(result.current.failed).toBe(true)
    expect(result.current.capturing).toBeNull()
    expect(toCanvas).toHaveBeenCalledOnce()
    expect(error).toHaveBeenCalledOnce()
  })

  function pngCanvas() {
    const canvas = document.createElement("canvas")
    canvas.toBlob = (callback) => callback(new Blob(["png"], { type: "image/png" }))
    return canvas
  }

  function phoneThatShares(share: (data: ShareData) => Promise<void>) {
    vi.stubGlobal("matchMedia", () => ({ matches: true }))
    Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true })
    Object.defineProperty(navigator, "share", { configurable: true, value: vi.fn(share) })
  }

  it("on a phone, opens the share sheet right after drawing", async () => {
    phoneThatShares(() => Promise.resolve())
    toCanvas.mockResolvedValue(pngCanvas())
    const onSaved = vi.fn()
    const { result } = renderHook(() =>
      useStoryScreen({ login: "octocat", year: 2026, current: 2, onSaved })
    )
    withStill(result)
    await act(() => result.current.save(2, "rhythm"))

    expect(navigator.share).toHaveBeenCalledOnce()
    expect(onSaved).toHaveBeenCalledWith("rhythm")
    expect(result.current.shareReady).toBe(false)
  })

  it("asks for a second tap when the sheet refuses to open after drawing", async () => {
    let calls = 0
    phoneThatShares(() =>
      ++calls === 1
        ? Promise.reject(new DOMException("late", "NotAllowedError"))
        : Promise.resolve()
    )
    toCanvas.mockResolvedValue(pngCanvas())
    const onSaved = vi.fn()
    const { result } = renderHook(() =>
      useStoryScreen({ login: "octocat", year: 2026, current: 2, onSaved })
    )
    withStill(result)
    await act(() => result.current.save(2, "rhythm"))

    expect(result.current.shareReady).toBe(true)
    expect(onSaved).not.toHaveBeenCalled()

    await act(() => result.current.share())
    expect(navigator.share).toHaveBeenCalledTimes(2)
    expect(onSaved).toHaveBeenCalledWith("rhythm")
    expect(result.current.shareReady).toBe(false)
  })

  it("keeps the file ready when the share sheet is closed, and downloads it when sharing is refused", async () => {
    toCanvas.mockResolvedValue(pngCanvas())
    const clicks = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {})
    vi.stubGlobal("URL", { ...URL, createObjectURL: () => "blob:x", revokeObjectURL: vi.fn() })

    phoneThatShares(() => Promise.reject(new DOMException("late", "NotAllowedError")))
    const { result } = renderHook(() =>
      useStoryScreen({ login: "octocat", year: 2026, current: 1 })
    )
    withStill(result)
    await act(() => result.current.save(1, "volume"))
    expect(result.current.shareReady).toBe(true)

    phoneThatShares(() => Promise.reject(new DOMException("closed", "AbortError")))
    await act(() => result.current.share())
    expect(result.current.shareReady).toBe(true)
    expect(clicks).not.toHaveBeenCalled()

    phoneThatShares(() => Promise.reject(new DOMException("no tap", "NotAllowedError")))
    await act(() => result.current.share())
    expect(result.current.shareReady).toBe(false)
    expect(clicks).toHaveBeenCalledOnce()
  })

  it("forgets a failure once the story moves to another screen", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }))
    vi.spyOn(console, "error").mockImplementation(() => {})
    toCanvas.mockRejectedValue(new Error("no canvas"))
    const { result, rerender } = renderHook(
      ({ current }) => useStoryScreen({ login: "octocat", year: 2026, current }),
      { initialProps: { current: 0 } }
    )
    withStill(result)
    await act(() => result.current.save(0, "open"))
    expect(result.current.failed).toBe(true)
    rerender({ current: 1 })
    expect(result.current.failed).toBe(false)
  })
})
