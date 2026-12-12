import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { ListPlayer, PlayerDetail } from "@/types/player.types"

import { DuelStage } from "@/features/duels/components/DuelStage"
import { getPlayer } from "@/api/players.functions"
import { renderWithProviders } from "@/test/render"

vi.mock("@/api/players.functions", () => ({
  getPlayer: vi.fn()
}))
vi.mock("@/api/home-top.functions", () => ({}))
vi.mock("@/api/player-list.functions", () => ({}))

const stat = (key: string, value: number) => ({ key, value })

function makePlayer(login: string, name: string): ListPlayer {
  return {
    login,
    name,
    avatarUrl: "https://avatars.githubusercontent.com/u/1?v=4",
    club: null,
    position: "Backend",
    ovr: 82,
    ovrExact: 82,
    rarity: "gold",
    title: { stat: "act", rarity: "gold", variant: 0 },
    stats: {
      act: stat("act", 80),
      imp: stat("imp", 81),
      com: stat("com", 82),
      rep: stat("rep", 83),
      con: stat("con", 84),
      exp: stat("exp", 85)
    },
    year: { commits: 200, prs: 20, reviews: 10, issues: 5, activeDays: 100, longestStreak: 14 },
    career: { followers: 100, stars: 500, contributions: 1000 },
    badges: [],
    fetchedAt: "2026-11-29T00:00:00Z"
  } as unknown as ListPlayer
}

const LEFT = makePlayer("octocat", "The Octocat")
const RIVAL = makePlayer("ada", "Ada Lovelace")

describe("DuelStage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getPlayer).mockResolvedValue({
      ...LEFT,
      similar: [{ player: RIVAL, shared: [], match: null }],
      similarTr: [],
      similarCreators: []
    } as unknown as PlayerDetail)
  })

  it("shows an empty slot that focuses the waiting search when nobody is close", async () => {
    const user = userEvent.setup()
    vi.mocked(getPlayer).mockResolvedValue({
      ...LEFT,
      similar: [],
      similarTr: [],
      similarCreators: []
    } as unknown as PlayerDetail)
    renderWithProviders(
      <>
        <label htmlFor="duel-right">Developer 2</label>
        <input id="duel-right" type="text" />
        <DuelStage
          left={LEFT}
          right={null}
          preselectedLogin="octocat"
          inputIds={{ left: "duel-left", right: "duel-right" }}
          onPick={vi.fn()}
          action={null}
        />
      </>
    )

    const input = screen.getByRole("textbox", { name: "Developer 2" })
    await user.click(await screen.findByRole("button", { name: "Pick a rival" }))
    expect(input).toHaveFocus()
  })

  it("lists suggested rivals and picks one on click", async () => {
    const user = userEvent.setup()
    const onPick = vi.fn()
    renderWithProviders(
      <DuelStage
        left={LEFT}
        right={null}
        preselectedLogin="octocat"
        inputIds={{ left: "duel-left", right: "duel-right" }}
        onPick={onPick}
        action={null}
      />
    )

    const rivalButton = await screen.findByRole("button", {
      name: "Pick Ada Lovelace as the rival"
    })
    await user.click(rivalButton)
    expect(onPick).toHaveBeenCalledWith("right", RIVAL)
  })
})
