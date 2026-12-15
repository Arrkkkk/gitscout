import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { toast, Toaster } from "sonner"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { TooltipProvider } from "@/components/ui/tooltip"
import { DreamTeamButton } from "@/features/players/components/DreamTeamButton"
import { renderWithProviders } from "@/test/render"

type TestViewer = { login: string; eligible: boolean; dreamTeam: string[] }

const state = vi.hoisted(() => ({
  viewer: null as TestViewer | null,
  save: vi.fn<(input: { data: { dreamTeam?: string[] } }) => Promise<void>>()
}))

vi.mock("@/api/auth.functions", () => ({
  getViewer: () => Promise.resolve(state.viewer),
  startGithubLogin: vi.fn(),
  logout: vi.fn()
}))

vi.mock("@/api/account.functions", () => ({
  updateProfileDetails: (input: { data: { dreamTeam?: string[] } }) => state.save(input)
}))

vi.mock("@/api/player-list.functions", () => ({
  getPlayersByLogin: ({ data }: { data: { logins: string[] } }) =>
    Promise.resolve(
      data.logins.map((login) => ({
        login,
        name: `Name ${login}`,
        avatarUrl: "https://a.test/x.png"
      }))
    )
}))

vi.mock("@/lib/analytics", () => ({ trackEvent: vi.fn() }))

const PLAYER = { login: "Octocat", name: "The Octocat", avatarUrl: "https://a.test/octocat.png" }

function renderButton() {
  return renderWithProviders(
    <TooltipProvider>
      <DreamTeamButton player={PLAYER} />
      <Toaster />
    </TooltipProvider>
  )
}

/** The button once the session has answered. */
const heart = (name: string) => screen.findByRole("button", { name })

describe("DreamTeamButton", () => {
  beforeAll(() => {
    // Sonner captures the pointer to let a toast be swiped away; jsdom has no pointer capture.
    Element.prototype.setPointerCapture = vi.fn()
  })

  afterEach(() => {
    // The toaster's list outlives each test; an old toast's undo would act on an unmounted button.
    toast.dismiss()
  })

  beforeEach(() => {
    state.viewer = null
    // The fake server keeps what it is sent, so the session read after a save shows it.
    state.save.mockReset().mockImplementation(({ data }) => {
      if (state.viewer && data.dreamTeam)
        state.viewer = { ...state.viewer, dreamTeam: data.dreamTeam }
      return Promise.resolve()
    })
  })

  it("explains the dream team to a visitor who isn't signed in and saves nothing", async () => {
    const user = userEvent.setup()
    renderButton()

    await user.click(await heart("Add to dream team"))

    expect(await screen.findByRole("dialog", { name: "Dream team" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /verify with github/i })).toBeInTheDocument()
    expect(state.save).not.toHaveBeenCalled()
  })

  it("asks a signed-in account that isn't verified to sign in again", async () => {
    const user = userEvent.setup()
    state.viewer = { login: "me", eligible: false, dreamTeam: [] }
    renderButton()

    await user.click(await heart("Add to dream team"))

    expect(await screen.findByText("Sign out and sign in again to build your squad.")).toBeVisible()
    expect(screen.queryByRole("button", { name: /verify with github/i })).toBeNull()
  })

  it("fills the heart and shows the squad before the save has answered", async () => {
    const user = userEvent.setup()
    state.viewer = { login: "me", eligible: true, dreamTeam: ["ada"] }
    // The save never answers: everything below has to show without it.
    state.save.mockReturnValue(new Promise(() => undefined))
    renderButton()

    await user.click(await heart("Add to dream team"))

    expect(screen.getByRole("button", { name: "Remove from dream team" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    expect(await screen.findByText("The Octocat joined your dream team")).toBeInTheDocument()
    expect(screen.getByRole("img", { name: "The Octocat" })).toHaveClass("ring-heart")
    expect(screen.getByText("2/5")).toBeInTheDocument()
    expect(state.save).toHaveBeenCalledWith({ data: { dreamTeam: ["ada", "Octocat"] } })
  })

  it("takes a picked player out, whatever the case of their username", async () => {
    const user = userEvent.setup()
    state.viewer = { login: "me", eligible: true, dreamTeam: ["ada", "octocat"] }
    renderButton()

    const button = await heart("Remove from dream team")
    expect(button).toHaveAttribute("aria-pressed", "true")
    await user.click(button)

    expect(await heart("Add to dream team")).toHaveAttribute("aria-pressed", "false")
    expect(state.save).toHaveBeenCalledWith({ data: { dreamTeam: ["ada"] } })
  })

  it("sends an undo after the removal it takes back, never alongside it", async () => {
    const user = userEvent.setup()
    state.viewer = { login: "me", eligible: true, dreamTeam: ["ada", "octocat"] }
    let finishRemove: () => void = () => undefined
    state.save.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finishRemove = resolve
      })
    )
    renderButton()

    await user.click(await heart("Remove from dream team"))
    await user.click(await screen.findByRole("button", { name: "Undo" }))

    expect(await heart("Remove from dream team")).toBeInTheDocument()
    expect(state.save).toHaveBeenCalledTimes(1)
    finishRemove()
    await waitFor(() => expect(state.save).toHaveBeenCalledTimes(2))
    expect(state.save).toHaveBeenLastCalledWith({ data: { dreamTeam: ["ada", "octocat"] } })
  })

  it("leads from the add toast to the squad in settings, with no undo there", async () => {
    const user = userEvent.setup()
    state.viewer = { login: "me", eligible: true, dreamTeam: [] }
    const { history } = renderWithProviders(
      <TooltipProvider>
        <DreamTeamButton player={PLAYER} />
        <Toaster />
      </TooltipProvider>,
      { route: { path: "/{-$lang}/u/$username" }, initialPath: "/u/octocat" }
    )

    await user.click(await heart("Add to dream team"))
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull()
    await user.click(await screen.findByRole("button", { name: "View my team" }))

    await waitFor(() => expect(history.location.pathname).toBe("/settings"))
    expect(history.location.hash).toBe("#dream")
  })

  it("turns the toast into the error and puts the heart back when the save fails", async () => {
    const user = userEvent.setup()
    state.viewer = { login: "me", eligible: true, dreamTeam: ["ada"] }
    state.save.mockRejectedValue(new Error("network"))
    vi.spyOn(console, "error").mockImplementation(() => undefined)
    renderButton()

    await user.click(await heart("Add to dream team"))

    expect(await screen.findByText("Couldn't save your dream team")).toBeInTheDocument()
    expect(await heart("Add to dream team")).toHaveAttribute("aria-pressed", "false")
  })

  it("asks who makes room in a full squad and keeps the slot order", async () => {
    const user = userEvent.setup()
    state.viewer = { login: "me", eligible: true, dreamTeam: ["a", "b", "c", "d", "e"] }
    renderButton()

    await user.click(await heart("Add to dream team"))
    expect(state.save).not.toHaveBeenCalled()
    await user.click(await screen.findByRole("button", { name: "Swap Name c for The Octocat" }))

    expect(state.save).toHaveBeenCalledWith({
      data: { dreamTeam: ["a", "b", "Octocat", "d", "e"] }
    })
  })
})
