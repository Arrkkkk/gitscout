import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { useCountUp } from "@/features/duels/hooks/use-count-up"

describe("useCountUp", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it("waits 450ms, then counts one step every 200ms", () => {
    const { result } = renderHook(() => useCountUp(3))
    act(() => vi.advanceTimersByTime(449))
    expect(result.current).toBe(0)
    act(() => vi.advanceTimersByTime(1))
    expect(result.current).toBe(1)
    act(() => vi.advanceTimersByTime(200))
    expect(result.current).toBe(2)
    act(() => vi.advanceTimersByTime(200))
    expect(result.current).toBe(3)
    expect(vi.getTimerCount()).toBe(0)
  })

  it("honours a custom delay and step", () => {
    const { result } = renderHook(() => useCountUp(3, { delay: 100, step: 50 }))
    act(() => vi.advanceTimersByTime(99))
    expect(result.current).toBe(0)
    act(() => vi.advanceTimersByTime(1))
    expect(result.current).toBe(1)
    act(() => vi.advanceTimersByTime(50))
    expect(result.current).toBe(2)
    act(() => vi.advanceTimersByTime(50))
    expect(result.current).toBe(3)
    expect(vi.getTimerCount()).toBe(0)
  })

  it("stays at 0 for a target of 0", () => {
    const { result } = renderHook(() => useCountUp(0))
    act(() => vi.advanceTimersByTime(1000))
    expect(result.current).toBe(0)
  })

  it("shows the target right away under reduced motion", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }))
    const { result } = renderHook(() => useCountUp(3))
    act(() => vi.advanceTimersByTime(0))
    expect(result.current).toBe(3)
    expect(vi.getTimerCount()).toBe(0)
  })

  it("clears its timer on unmount", () => {
    const { unmount } = renderHook(() => useCountUp(3))
    act(() => vi.advanceTimersByTime(450))
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
