import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  copyOrDownloadPng,
  downloadBlob,
  isImageSaved,
  saveImage,
  shareImage
} from "@/helpers/card/save-image"

class FakeClipboardItem {
  constructor(readonly items: Record<string, Promise<Blob>>) {}
}

const png = () => new Blob(["png"], { type: "image/png" })

describe("save-image", () => {
  let click: ReturnType<typeof vi.spyOn>
  let anchors: HTMLAnchorElement[]
  const revokeObjectURL = vi.fn()

  beforeEach(() => {
    anchors = []
    // A real click on a blob address makes jsdom log that navigation is not implemented.
    click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      anchors.push(this)
    })
    vi.stubGlobal("URL", { ...URL, createObjectURL: () => "blob:x", revokeObjectURL })
    vi.stubGlobal("ClipboardItem", FakeClipboardItem)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    vi.useRealTimers()
    revokeObjectURL.mockReset()
  })

  const stubClipboard = (write: (items: FakeClipboardItem[]) => Promise<void>) => {
    const spy = vi.fn(write)
    vi.stubGlobal("navigator", { ...navigator, clipboard: { write: spy } })
    return spy
  }

  it("writes the unresolved PNG to the clipboard during the click, as Safari needs", async () => {
    let resolvePng: (blob: Blob) => void = () => {}
    const pending = new Promise<Blob>((resolve) => (resolvePng = resolve))
    const write = stubClipboard(async ([item]) => {
      await item?.items["image/png"]
    })

    const result = copyOrDownloadPng(pending, "card.png")
    expect(write).toHaveBeenCalledOnce()
    expect(write.mock.calls[0]?.[0][0]?.items["image/png"]).toBe(pending)

    resolvePng(png())
    await expect(result).resolves.toBe("copied")
    expect(click).not.toHaveBeenCalled()
  })

  it("downloads the file when the clipboard refuses, without reporting an error", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
    stubClipboard(() => Promise.reject(new DOMException("denied", "NotAllowedError")))

    await expect(copyOrDownloadPng(Promise.resolve(png()), "card.png")).resolves.toBe("downloaded")
    expect(anchors).toHaveLength(1)
    expect(anchors[0]?.download).toBe("card.png")
    expect(consoleError).not.toHaveBeenCalled()
  })

  it("downloads the file when the browser has no ClipboardItem", async () => {
    vi.stubGlobal("ClipboardItem", undefined)
    const write = stubClipboard(() => Promise.resolve())

    await expect(copyOrDownloadPng(Promise.resolve(png()), "card.png")).resolves.toBe("downloaded")
    expect(write).not.toHaveBeenCalled()
    expect(anchors[0]?.download).toBe("card.png")
  })

  it("rejects with the PNG's own error when no image can be made", async () => {
    const failure = new Error("no canvas")
    // A browser rejects the write too when the item's promise fails.
    stubClipboard(async ([item]) => {
      await item?.items["image/png"]
    })

    await expect(copyOrDownloadPng(Promise.reject(failure), "card.png")).rejects.toBe(failure)
    expect(click).not.toHaveBeenCalled()
  })

  it("frees the download's address only after a moment", () => {
    vi.useFakeTimers()

    downloadBlob(png(), "story.png")
    expect(anchors[0]?.download).toBe("story.png")
    vi.advanceTimersByTime(999)
    expect(revokeObjectURL).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:x")
  })

  describe("saveImage and shareImage", () => {
    const file = () => new File([png()], "card.png", { type: "image/png" })

    const stubDevice = (coarse: boolean, share: () => Promise<void>) => {
      const spy = vi.fn(share)
      vi.stubGlobal("matchMedia", () => ({ matches: coarse }))
      vi.stubGlobal("navigator", { ...navigator, canShare: () => true, share: spy })
      return spy
    }

    it("downloads on a desktop without opening the share sheet", async () => {
      const share = stubDevice(false, () => Promise.resolve())
      await expect(saveImage(file())).resolves.toBe("downloaded")
      expect(share).not.toHaveBeenCalled()
      expect(anchors.map((anchor) => anchor.download)).toEqual(["card.png"])
    })

    it("opens the share sheet on a phone, so the picture can go to Photos", async () => {
      const share = stubDevice(true, () => Promise.resolve())
      await expect(saveImage(file())).resolves.toBe("shared")
      expect(share).toHaveBeenCalledWith({ files: [expect.any(File)] })
      expect(click).not.toHaveBeenCalled()
    })

    it("asks for a fresh tap when the sheet refuses after drawing, and treats closing it as a choice", async () => {
      stubDevice(true, () => Promise.reject(new DOMException("late", "NotAllowedError")))
      await expect(saveImage(file())).resolves.toBe("needs-tap")
      stubDevice(true, () => Promise.reject(new DOMException("closed", "AbortError")))
      await expect(saveImage(file())).resolves.toBe("cancelled")
      expect(click).not.toHaveBeenCalled()
    })

    it("downloads on the second tap when the sheet still refuses", async () => {
      stubDevice(true, () => Promise.reject(new DOMException("no", "NotAllowedError")))
      await expect(shareImage(file())).resolves.toBe("downloaded")
      expect(anchors.map((anchor) => anchor.download)).toEqual(["card.png"])
    })

    it("counts only a shared or downloaded picture as saved", () => {
      expect(isImageSaved("shared")).toBe(true)
      expect(isImageSaved("downloaded")).toBe(true)
      expect(isImageSaved("cancelled")).toBe(false)
      expect(isImageSaved("needs-tap")).toBe(false)
      expect(isImageSaved("skipped")).toBe(false)
    })
  })
})
