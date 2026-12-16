import { act, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { ListPlayer } from "@/types/player.types"

import { OwnerNudge } from "@/features/players/components/OwnerNudge"
import { renderWithProviders } from "@/test/render"

const { getViewer, startGithubLogin, trackEvent } = vi.hoisted(() => ({
  getViewer: vi.fn(),
  startGithubLogin: vi.fn(),
  trackEvent: vi.fn()
}))

vi.mock("@/lib/analytics", () => ({ trackEvent }))
vi.mock("@/api/auth.functions", () => ({ getViewer, logout: vi.fn(), startGithubLogin }))

const player = { login: "octocat", rarity: "gold" } as unknown as ListPlayer

const observers: {
  callback: IntersectionObserverCallback
  disconnect: ReturnType<typeof vi.fn>
}[] = []

class FakeObserver {
  disconnect = vi.fn()
  observe = vi.fn()
  constructor(callback: IntersectionObserverCallback) {
    observers.push({ callback, disconnect: this.disconnect })
  }
}

/** Reports where the verify button is: on the screen, or `top` pixels from its upper edge. */
function report(isIntersecting: boolean, top: number) {
  const entry = { isIntersecting, boundingClientRect: { top } } as IntersectionObserverEntry
  act(() => observers.at(-1)?.callback([entry], {} as IntersectionObserver))
}

function renderNudge(shown: ListPlayer = player) {
  return renderWithProviders(<OwnerNudge player={shown} />, { route: { path: "/" } })
}

const verifyButtons = () => screen.queryAllByRole("button", { name: "Verify with GitHub" })

beforeEach(() => vi.stubGlobal("IntersectionObserver", FakeObserver))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
  observers.length = 0
})

describe("OwnerNudge", () => {
  it("offers a signed-out visitor to verify the card", async () => {
    getViewer.mockResolvedValue(null)
    startGithubLogin.mockRejectedValue(new Error("auth:start-failed"))
    renderNudge()

    expect(
      await screen.findByText("Your card updates daily and shows when it moves up a tier")
    ).toBeInTheDocument()
    await userEvent.click(await screen.findByRole("button", { name: "Verify with GitHub" }))

    expect(trackEvent).toHaveBeenCalledWith({ name: "sign_in_started", placement: "card_reveal" })
    expect(await screen.findByRole("alert")).toBeInTheDocument()
  })

  it("gives the signed-in owner the README without asking", async () => {
    getViewer.mockResolvedValue({ login: "Octocat" })
    renderNudge()
    expect(await screen.findByRole("button", { name: "Add to my profile" })).toBeInTheDocument()
    expect(screen.getByText("Your card is ready")).toBeInTheDocument()
    expect(screen.queryByText("Is this your card?")).not.toBeInTheDocument()
    expect(verifyButtons()).toHaveLength(0)
  })

  it("sends a signed-out visitor of a verified card to sign in", async () => {
    getViewer.mockResolvedValue(null)
    renderNudge({ ...player, verified: true })
    const link = await screen.findByRole("link", { name: "Add to my profile" })
    expect(link).toHaveAttribute("href", "/login")
    expect(screen.getByText("Is this your card?")).toBeInTheDocument()
    expect(verifyButtons()).toHaveLength(0)
  })

  it("asks nothing of someone signed in as another person", async () => {
    getViewer.mockResolvedValue({ login: "torvalds" })
    const { container } = renderNudge()

    await vi.waitFor(() => expect(getViewer).toHaveBeenCalled())
    await act(async () => {})

    expect(container).toBeEmptyDOMElement()
  })

  it("keeps a copy at the bottom until the button has been seen, and never again", async () => {
    getViewer.mockResolvedValue(null)
    const { container } = renderNudge()
    await screen.findByRole("button", { name: "Verify with GitHub" })
    expect(verifyButtons()).toHaveLength(1)

    report(false, 900)
    expect(verifyButtons()).toHaveLength(2)

    report(true, 600)
    expect(verifyButtons()).toHaveLength(1)
    expect(
      within(container).getByRole("button", { name: "Verify with GitHub" })
    ).toBeInTheDocument()
    expect(observers.at(-1)?.disconnect).toHaveBeenCalled()
  })
})
