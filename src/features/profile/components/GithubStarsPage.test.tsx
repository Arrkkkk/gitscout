import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider
} from "@tanstack/react-router"
import { screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { ListPlayer } from "@/types/player.types"
import { GITHUB_STAR_LOGIN_BATCHES } from "@/constants/github-star.constants"

import { GithubStarsPage } from "@/features/profile/components/GithubStarsPage"
import { getPlayersByLogin } from "@/api/player-list.functions"
import { renderWithProviders } from "@/test/render"

vi.mock("@/api/player-list.functions", () => ({
  getPlayersByLogin: vi.fn()
}))

const stat = (key: string, value: number) => ({ key, value })

function starPlayer(login: string, name: string): ListPlayer {
  return {
    login,
    name,
    avatarUrl: "https://avatars.githubusercontent.com/u/1?v=4",
    club: null,
    position: "Frontend",
    ovr: 80,
    ovrExact: 80,
    rarity: "gold",
    title: { stat: "imp", rarity: "gold", variant: 1 },
    stats: {
      act: stat("act", 80),
      imp: stat("imp", 80),
      com: stat("com", 80),
      rep: stat("rep", 80),
      con: stat("con", 80),
      exp: stat("exp", 80)
    },
    year: { commits: 500, prs: 10, reviews: 5, issues: 2, activeDays: 200, longestStreak: 30 },
    career: { followers: 2_000, stars: 1_000, contributions: 3_000 },
    badges: [],
    fetchedAt: "2026-12-01T00:00:00Z"
  } as unknown as ListPlayer
}

function renderGithubStars() {
  const rootRoute = createRootRoute({ component: () => <GithubStarsPage /> })
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: ["/github-stars"] })
  })
  return renderWithProviders(<RouterProvider router={router} />)
}

describe("GithubStarsPage", () => {
  beforeEach(() => {
    vi.mocked(getPlayersByLogin).mockResolvedValue([])
  })

  it("asks for every GitHub Star in batches", () => {
    expect(GITHUB_STAR_LOGIN_BATCHES.every((batch) => batch.length <= 10)).toBe(true)
  })

  it("shows the returned stars as GitHub Star cards in name order, linked to the profile", async () => {
    vi.mocked(getPlayersByLogin).mockImplementation(async ({ data }) =>
      data.logins.includes("antfu")
        ? [starPlayer("antfu", "Anthony Fu"), starPlayer("angiejones", "Angie Jones")]
        : []
    )

    const { container } = renderGithubStars()

    expect(await screen.findByRole("heading", { name: "GitHub Stars" })).toBeInTheDocument()
    const section = await screen.findByRole("region", { name: "GitHub Stars" })
    await screen.findByRole("link", { name: "Open Anthony Fu's card" })

    const links = within(section).getAllByRole("link")
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/u/angiejones", "/u/antfu"])
    expect(container.querySelectorAll('[data-occasion="github-star"]')).toHaveLength(2)
  }, 15_000)

  it("narrows the cards by role and clears the filter", async () => {
    vi.mocked(getPlayersByLogin).mockImplementation(async ({ data }) =>
      data.logins.includes("antfu")
        ? [
            starPlayer("antfu", "Anthony Fu"),
            { ...starPlayer("angiejones", "Angie Jones"), position: "Backend" }
          ]
        : []
    )
    const user = userEvent.setup()
    renderGithubStars()
    const section = await screen.findByRole("region", { name: "GitHub Stars" })
    await screen.findByRole("link", { name: "Open Anthony Fu's card" })

    await user.click(within(section).getByRole("button", { name: "Role" }))
    await user.click(await screen.findByRole("menuitemradio", { name: /Backend/ }))

    expect(
      within(section)
        .getAllByRole("link")
        .map((link) => link.getAttribute("href"))
    ).toEqual(["/u/angiejones"])
    expect(within(section).getByText("1 / 2 developers")).toBeInTheDocument()

    await user.click(within(section).getByRole("button", { name: "Clear filters" }))
    expect(within(section).getAllByRole("link")).toHaveLength(2)
  })
})
