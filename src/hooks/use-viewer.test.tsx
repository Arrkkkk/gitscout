import type { ReactNode } from "react"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { useStartGithubLogin } from "@/hooks/use-viewer"

const { startGithubLogin, trackEvent } = vi.hoisted(() => ({
  startGithubLogin: vi.fn(),
  trackEvent: vi.fn()
}))

vi.mock("@/lib/analytics", () => ({ trackEvent }))

vi.mock("@/api/auth.functions", () => ({
  getViewer: vi.fn(),
  logout: vi.fn(),
  startGithubLogin
}))

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
}

afterEach(() => {
  vi.unstubAllGlobals()
  startGithubLogin.mockReset()
  trackEvent.mockReset()
  localStorage.clear()
  document.documentElement.removeAttribute("data-signed-in")
})

describe("useStartGithubLogin", () => {
  it("remembers the sign-in before leaving for GitHub", async () => {
    const assign = vi.fn(() => expect(localStorage.getItem("gs-signed-in")).toBe("1"))
    vi.stubGlobal("location", { ...window.location, assign })
    startGithubLogin.mockResolvedValue({ url: "https://example.com/authorize" })
    const { result } = renderHook(() => useStartGithubLogin("login"), { wrapper })

    act(() => result.current.mutate())

    await waitFor(() => expect(assign).toHaveBeenCalledWith("https://example.com/authorize"))
  })

  it("counts the sign-in by where it was started", async () => {
    startGithubLogin.mockRejectedValue(new Error("auth:start-failed"))
    const { result } = renderHook(() => useStartGithubLogin("league", "league"), { wrapper })

    act(() => result.current.mutate())

    await waitFor(() =>
      expect(trackEvent).toHaveBeenCalledWith({ name: "sign_in_started", placement: "league" })
    )
  })

  it("remembers nothing when sign-in can't start", async () => {
    startGithubLogin.mockRejectedValue(new Error("auth:start-failed"))
    const { result } = renderHook(() => useStartGithubLogin("login"), { wrapper })

    act(() => result.current.mutate())

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(localStorage.getItem("gs-signed-in")).toBeNull()
  })
})
