import { act, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { usePauseOffscreen } from "@/hooks/use-pause-offscreen"

const observers: {
  callback: IntersectionObserverCallback
  observe: ReturnType<typeof vi.fn>
  disconnect: ReturnType<typeof vi.fn>
}[] = []

class FakeObserver {
  disconnect = vi.fn()
  observe = vi.fn()
  constructor(callback: IntersectionObserverCallback) {
    observers.push({ callback, observe: this.observe, disconnect: this.disconnect })
  }
}

function report(isIntersecting: boolean) {
  const entry = { isIntersecting } as IntersectionObserverEntry
  act(() => observers.at(-1)?.callback([entry], {} as IntersectionObserver))
}

function Loop() {
  const ref = usePauseOffscreen<HTMLDivElement>()
  return <div ref={ref} data-testid="loop" />
}

afterEach(() => {
  vi.unstubAllGlobals()
  observers.length = 0
})

describe("usePauseOffscreen", () => {
  describe("with IntersectionObserver", () => {
    beforeEach(() => vi.stubGlobal("IntersectionObserver", FakeObserver))

    it("pauses the element while it is off screen and resumes it on screen", () => {
      render(<Loop />)
      const loop = screen.getByTestId("loop")
      expect(observers.at(-1)?.observe).toHaveBeenCalledWith(loop)
      expect(loop).not.toHaveAttribute("data-paused")

      report(false)
      expect(loop).toHaveAttribute("data-paused")

      report(true)
      expect(loop).not.toHaveAttribute("data-paused")
    })

    it("stops observing on unmount", () => {
      const { unmount } = render(<Loop />)
      unmount()
      expect(observers.at(-1)?.disconnect).toHaveBeenCalled()
    })
  })

  it("leaves the element running where IntersectionObserver is missing", () => {
    vi.stubGlobal("IntersectionObserver", undefined)
    render(<Loop />)
    expect(screen.getByTestId("loop")).not.toHaveAttribute("data-paused")
  })
})
