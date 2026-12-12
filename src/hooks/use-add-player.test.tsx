import type { ReactNode } from "react"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderHook, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { useAddPlayer } from "@/hooks/use-add-player"

const trackEvent = vi.fn()
vi.mock("@/lib/analytics", () => ({ trackEvent: (...args: unknown[]) => trackEvent(...args) }))

// The stream the server sends: scouting stages for a new card, then the saved card.
let streamed: unknown[] = []
vi.mock("@/api/add-player.functions", () => ({
  addPlayer: {},
  addPlayerStream: () =>
    Promise.resolve(
      (async function* () {
        for (const event of streamed) yield event
      })()
    )
}))

const DONE = { type: "done", player: { login: "octocat" } }

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

describe("useAddPlayer", () => {
  beforeEach(() => trackEvent.mockClear())

  it("counts a scouted card as new, with where it was asked for", async () => {
    streamed = [{ type: "stage", stage: "profile", profile: null }, DONE]
    const { result } = renderHook(() => useAddPlayer({ source: "home" }), { wrapper })
    result.current.mutate("octocat")
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(trackEvent).toHaveBeenCalledWith({
      name: "card_requested",
      login: "octocat",
      from: "home",
      new: true
    })
  })

  it("counts a card that already existed as a lookup", async () => {
    streamed = [DONE]
    const { result } = renderHook(() => useAddPlayer({ source: "duel_picker" }), { wrapper })
    result.current.mutate("octocat")
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(trackEvent).toHaveBeenCalledWith({
      name: "card_requested",
      login: "octocat",
      from: "duel_picker",
      new: false
    })
  })
})
