import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { ListPlayer } from "@/types/player.types"
import { CREATOR_CARD_BY_ID } from "@/constants/creator-cards.constants"

import { toFallbackCreatorPlayer } from "@/helpers/card/creator-card"

import { DreamTeamSection } from "@/features/players/components/DreamTeamSection"
import { renderWithProviders } from "@/test/render"

type TestViewer = { login: string; eligible: boolean; dreamTeam: string[] }

const player = (login: string): ListPlayer => ({
  ...toFallbackCreatorPlayer(CREATOR_CARD_BY_ID.torvalds),
  login,
  name: `Name ${login}`
})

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
    Promise.resolve(data.logins.map(player)),
  searchPlayers: ({ data }: { data: { q: string; exclude: string[] } }) =>
    Promise.resolve(
      ["ada", "linus"]
        .filter((login) => login.includes(data.q) && !data.exclude.includes(login))
        .map(player)
    )
}))

vi.mock("@/lib/analytics", () => ({ trackEvent: vi.fn() }))

const OWNER = { login: "me", name: "Me" }

function renderSection(players: ListPlayer[]) {
  return renderWithProviders(<DreamTeamSection owner={OWNER} players={players} />, {
    route: { path: "/{-$lang}/u/$username" },
    initialPath: "/u/me"
  })
}

describe("DreamTeamSection", () => {
  beforeEach(() => {
    state.viewer = null
    state.save.mockReset()
    state.save.mockImplementation(({ data }) => {
      if (state.viewer && data.dreamTeam)
        state.viewer = { ...state.viewer, dreamTeam: data.dreamTeam }
      return Promise.resolve()
    })
  })

  it("shows a visitor the picks with no way to edit them", async () => {
    renderSection([player("ada")])

    expect(await screen.findByRole("link", { name: /Name ada/ })).toBeInTheDocument()
    expect(screen.queryByRole("combobox", { name: "Add a developer" })).toBeNull()
  })

  it("stays hidden from a visitor when there are no picks", () => {
    renderSection([])

    expect(screen.queryByRole("heading", { name: "Dream team" })).toBeNull()
  })

  it("gives a verified owner one empty card to add from", async () => {
    state.viewer = { login: "me", eligible: true, dreamTeam: ["ada"] }
    renderSection([player("ada")])

    // The other open slots are plain places: one way in, not four tab stops doing the same thing.
    expect(await screen.findAllByRole("combobox", { name: "Add a developer" })).toHaveLength(1)
  })

  it("fills an empty card from the search at once and saves the squad behind it", async () => {
    const user = userEvent.setup()
    state.viewer = { login: "me", eligible: true, dreamTeam: [] }
    let finish: () => void = () => undefined
    state.save.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finish = resolve
      })
    )
    renderSection([])

    await user.click(await screen.findByRole("combobox", { name: "Add a developer" }))
    await user.type(await screen.findByPlaceholderText("Search and add a developer"), "lin")
    await user.click(await screen.findByRole("option", { name: /linus/ }))

    expect(await screen.findByRole("link", { name: /Name linus/ })).toBeInTheDocument()
    expect(state.save).toHaveBeenCalledWith({ data: { dreamTeam: ["linus"] } })
    // Focus moves on to the next empty card instead of falling to the page.
    await waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Add a developer" })).toHaveFocus()
    )
    finish()
  })
})
