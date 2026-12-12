import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider
} from "@tanstack/react-router"
import { screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { ListPlayer } from "@/types/player.types"
import { CREATOR_CARDS } from "@/constants/creator-cards.constants"

import { HallOfFamePage } from "@/features/leaderboard/components/HallOfFamePage"
import { getPlayersByLogin } from "@/api/player-list.functions"
import { renderWithProviders } from "@/test/render"

vi.mock("@/api/player-list.functions", () => ({
  getPlayersByLogin: vi.fn()
}))

const stat = (key: string, value: number) => ({ key, value })

function liveCreatorPlayer(login: string, name: string, ovr: number): ListPlayer {
  return {
    login,
    name,
    avatarUrl: "https://avatars.githubusercontent.com/u/1024025?v=4",
    club: null,
    position: "Systems",
    ovr,
    ovrExact: ovr,
    rarity: "icon",
    title: { stat: "exp", rarity: "icon", variant: 1 },
    stats: {
      act: stat("act", 99),
      imp: stat("imp", 99),
      com: stat("com", 90),
      rep: stat("rep", 99),
      con: stat("con", 98),
      exp: stat("exp", 99)
    },
    year: { commits: 500, prs: 10, reviews: 5, issues: 2, activeDays: 200, longestStreak: 30 },
    career: { followers: 200_000, stars: 190_000, contributions: 30_000 },
    badges: [],
    fetchedAt: "2026-12-01T00:00:00Z"
  } as unknown as ListPlayer
}

function renderHallOfFame() {
  const rootRoute = createRootRoute({ component: () => <HallOfFamePage /> })
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: ["/hall-of-fame"] })
  })
  return renderWithProviders(<RouterProvider router={router} />)
}

describe("HallOfFamePage", () => {
  beforeEach(() => {
    vi.mocked(getPlayersByLogin).mockResolvedValue([])
  })

  it("renders every creator card with its own theme, linked to the profile", async () => {
    const { container } = renderHallOfFame()

    expect(await screen.findByRole("heading", { name: "Hall of Fame" })).toBeInTheDocument()

    for (const creator of CREATOR_CARDS) {
      expect(container.querySelector(`figure[data-creator="${creator.id}"]`)).toBeInTheDocument()
      expect(screen.getByRole("link", { name: `Open ${creator.name}'s card` })).toHaveAttribute(
        "href",
        `/u/${creator.login}`
      )
    }
  }, 15_000)

  it("uses live database scores when returned for a creator while keeping creator design", async () => {
    vi.mocked(getPlayersByLogin).mockResolvedValue([
      liveCreatorPlayer("torvalds", "Linus Torvalds", 91)
    ])

    const { container } = renderHallOfFame()

    await screen.findByRole("link", { name: "Open Linus Torvalds's card" })
    await waitFor(() => {
      const figure = container.querySelector('figure[data-creator="torvalds"]')
      expect(figure).toBeInTheDocument()
      expect(figure).toHaveTextContent("91")
      expect(figure).toHaveTextContent("Linux & Git")
    })
  }, 15_000)
})
