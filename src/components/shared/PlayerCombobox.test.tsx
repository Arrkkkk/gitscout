import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { ListPlayer } from "@/types/player.types"

import { PlayerCombobox } from "@/components/shared/PlayerCombobox"
import { searchPlayers } from "@/api/player-list.functions"

vi.mock("@/api/player-list.functions", () => ({ searchPlayers: vi.fn() }))
vi.mock("@/api/players.functions", () => ({}))
vi.mock("@/api/home-top.functions", () => ({}))

const player = (login: string, name: string) =>
  ({
    login,
    name,
    avatarUrl: "https://avatars.githubusercontent.com/u/1?v=4",
    ovr: 80,
    rarity: "gold"
  }) as ListPlayer

const OLD = player("sindresorhus", "Sindre Sorhus")
const OCTOCAT = player("octocat", "The Octocat")
const TORVALDS = player("torvalds", "Linus Torvalds")

function renderCombobox(onChange = vi.fn()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <PlayerCombobox id="search" value={null} onChange={onChange} placeholder="Search" />
    </QueryClientProvider>
  )
  return onChange
}

describe("PlayerCombobox", () => {
  afterEach(() => {
    vi.mocked(searchPlayers).mockReset()
  })

  it("doesn't pick the previous list's first card on a quick Enter; it waits for the new results", async () => {
    let answer: (players: ListPlayer[]) => void = () => {}
    vi.mocked(searchPlayers).mockImplementation(({ data }: { data: { q: string } }) =>
      data.q === ""
        ? Promise.resolve([OLD])
        : new Promise<ListPlayer[]>((resolve) => {
            answer = resolve
          })
    )
    const user = userEvent.setup()
    const onChange = renderCombobox()
    const input = screen.getByRole("combobox")
    await user.click(input)
    expect(await screen.findByText("Sindre Sorhus")).toBeInTheDocument()

    await user.type(input, "torvalds{Enter}")
    expect(onChange).not.toHaveBeenCalled()

    await waitFor(() => expect(searchPlayers).toHaveBeenCalledTimes(2))
    answer([TORVALDS])
    await waitFor(() => expect(onChange).toHaveBeenCalled())
    expect(onChange.mock.calls[0]?.[0]).toEqual(TORVALDS)
    expect(onChange).not.toHaveBeenCalledWith(OLD, expect.anything())
  })

  it("picks a card at once when the typed name is its exact login", async () => {
    vi.mocked(searchPlayers).mockImplementation(({ data }: { data: { q: string } }) =>
      data.q === "" ? Promise.resolve([OLD, OCTOCAT]) : new Promise<ListPlayer[]>(() => {})
    )
    const user = userEvent.setup()
    const onChange = renderCombobox()
    const input = screen.getByRole("combobox")
    await user.click(input)
    expect(await screen.findByText("The Octocat")).toBeInTheDocument()

    await user.type(input, "octocat{Enter}")
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0]?.[0]).toEqual(OCTOCAT)
  })

  it("closes the popup when creating an unlisted player so surrounding controls are not blocked", async () => {
    vi.mocked(searchPlayers).mockResolvedValue([])
    const onCreate = vi.fn()
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const user = userEvent.setup()

    render(
      <QueryClientProvider client={client}>
        <div>
          <PlayerCombobox
            id="search"
            value={null}
            onChange={vi.fn()}
            onCreate={onCreate}
            placeholder="Search"
          />
          <button type="button">Next action</button>
        </div>
      </QueryClientProvider>
    )

    const input = screen.getByRole("combobox")
    await user.click(input)
    await user.type(input, "gracehopper")

    await waitFor(() =>
      expect(searchPlayers).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ q: "gracehopper" })
        })
      )
    )

    const createButton = await screen.findByRole("button", {
      name: "Create a card for @gracehopper and duel"
    })
    await user.click(createButton)

    expect(onCreate).toHaveBeenCalledWith("gracehopper")
    expect(input).toHaveAttribute("aria-expanded", "false")
    expect(screen.getByRole("button", { name: "Next action" })).toBeInTheDocument()
  })

  it("names the clear and open buttons", () => {
    vi.mocked(searchPlayers).mockResolvedValue([])
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <PlayerCombobox id="search" value={OCTOCAT} onChange={vi.fn()} placeholder="Search" />
      </QueryClientProvider>
    )
    expect(screen.getByRole("button", { name: "Clear" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Show options" })).toBeInTheDocument()
  })
})
