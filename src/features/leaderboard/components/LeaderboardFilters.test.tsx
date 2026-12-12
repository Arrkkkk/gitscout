import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { useLeaderboardSearch } from "@/hooks/use-leaderboard-search"

import { LeaderboardFilters } from "@/features/leaderboard/components/LeaderboardFilters"
import { renderWithProviders } from "@/test/render"

vi.mock("@/hooks/use-leaderboard-search", () => ({
  useLeaderboardSearch: vi.fn()
}))

const mockUseLeaderboardSearch = vi.mocked(useLeaderboardSearch)

function setupFilters(
  active: { star?: boolean; verified?: boolean; hallOfFame?: boolean; team?: boolean } = {}
) {
  const setFilters = vi.fn()
  mockUseLeaderboardSearch.mockReturnValue({
    search: {},
    filters: {
      positions: [],
      rarities: [],
      country: undefined,
      language: undefined,
      star: Boolean(active.star),
      verified: Boolean(active.verified),
      hallOfFame: Boolean(active.hallOfFame),
      team: Boolean(active.team)
    },
    extraColumns: [],
    hiddenColumns: [],
    update: vi.fn(),
    setFilters
  } as unknown as ReturnType<typeof useLeaderboardSearch>)
  return setFilters
}

describe("LeaderboardFilters", () => {
  beforeEach(() => {
    mockUseLeaderboardSearch.mockReset()
  })

  it("renders nothing when none of the extra filter options exist", () => {
    setupFilters()
    const { container } = renderWithProviders(
      <LeaderboardFilters
        facets={{ hasStars: false, hasVerified: false, hasHallOfFame: false, hasTeam: false }}
      />
    )
    expect(container.querySelector("button")).toBeNull()
  })

  it("shows active count badge and toggles an available filter", async () => {
    const user = userEvent.setup()
    const setFilters = setupFilters({ star: true, hallOfFame: true })

    renderWithProviders(
      <LeaderboardFilters
        facets={{ hasStars: true, hasVerified: true, hasHallOfFame: true, hasTeam: true }}
      />
    )

    const trigger = screen.getByRole("button", { name: /^More/ })
    expect(trigger).toHaveTextContent("2")
    await user.click(trigger)

    expect(await screen.findByRole("menuitemcheckbox", { name: "GitHub Star" })).toHaveAttribute(
      "aria-checked",
      "true"
    )
    const hofItem = screen.getByRole("menuitemcheckbox", { name: "Hall of Fame" })
    const verifiedItem = screen.getByRole("menuitemcheckbox", { name: "Verified" })
    expect(hofItem).toHaveAttribute("aria-checked", "true")
    expect(verifiedItem).toHaveAttribute("aria-checked", "false")

    await user.click(verifiedItem)
    expect(setFilters).toHaveBeenCalledWith({ verified: true })
  })

  it("hides unavailable options and turns off an active Hall of Fame filter", async () => {
    const user = userEvent.setup()
    const setFilters = setupFilters({ hallOfFame: true })

    renderWithProviders(
      <LeaderboardFilters
        facets={{ hasStars: false, hasVerified: false, hasHallOfFame: true, hasTeam: false }}
      />
    )

    await user.click(screen.getByRole("button", { name: /^More/ }))
    const hofItem = await screen.findByRole("menuitemcheckbox", { name: "Hall of Fame" })
    expect(screen.queryByRole("menuitemcheckbox", { name: "GitHub Star" })).toBeNull()
    expect(screen.queryByRole("menuitemcheckbox", { name: "Verified" })).toBeNull()

    await user.click(hofItem)
    expect(setFilters).toHaveBeenCalledWith({ hallOfFame: false })
  })

  it("turns on the team card filter", async () => {
    const user = userEvent.setup()
    const setFilters = setupFilters()

    renderWithProviders(
      <LeaderboardFilters
        facets={{ hasStars: false, hasVerified: false, hasHallOfFame: false, hasTeam: true }}
      />
    )

    await user.click(screen.getByRole("button", { name: /^More/ }))
    await user.click(await screen.findByRole("menuitemcheckbox", { name: "Team card" }))
    expect(setFilters).toHaveBeenCalledWith({ team: true })
  })
})
