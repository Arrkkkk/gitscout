import { afterEach, describe, expect, it, vi } from "vitest"

import { canShareNatively } from "@/helpers/can-share-natively"

const originalMatchMedia = window.matchMedia
const originalShare = navigator.share

function setup({ coarse, share }: { coarse: boolean; share: boolean }) {
  window.matchMedia = vi.fn().mockReturnValue({ matches: coarse })
  Object.defineProperty(navigator, "share", {
    configurable: true,
    value: share ? vi.fn() : undefined
  })
}

describe("canShareNatively", () => {
  afterEach(() => {
    window.matchMedia = originalMatchMedia
    Object.defineProperty(navigator, "share", { configurable: true, value: originalShare })
  })

  it("is true on a touch device with a share sheet", () => {
    setup({ coarse: true, share: true })
    expect(canShareNatively()).toBe(true)
  })

  it("is false on desktop even when the browser has a share sheet", () => {
    setup({ coarse: false, share: true })
    expect(canShareNatively()).toBe(false)
  })

  it("is false on a touch device without a share sheet", () => {
    setup({ coarse: true, share: false })
    expect(canShareNatively()).toBe(false)
  })
})
