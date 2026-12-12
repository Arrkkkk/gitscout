import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { Position } from "@/types/player.types"

import { useLeaderboardSearch } from "@/hooks/use-leaderboard-search"

import { RoleFilterMenu } from "@/features/leaderboard/components/RoleFilterMenu"
import { renderWithProviders } from "@/test/render"

vi.mock("@/hooks/use-leaderboard-search", () => ({
  useLeaderboardSearch: vi.fn()
}))

const mockUseLeaderboardSearch = vi.mocked(useLeaderboardSearch)

const FACETS = {
  positions: ["Backend", "Frontend"] as Position[]
}

function setupSearch(positions: Position[]) {
  const setFilters = vi.fn()
  mockUseLeaderboardSearch.mockReturnValue({
    search: {},
    filters: {
      positions,
      rarities: [],
      country: undefined,
      language: undefined,
      star: false,
      verified: false,
      hallOfFame: false,
      team: false
    },
    extraColumns: [],
    hiddenColumns: [],
    update: vi.fn(),
    setFilters
  } as unknown as ReturnType<typeof useLeaderboardSearch>)
  return setFilters
}

describe("RoleFilterMenu", () => {
  beforeEach(() => {
    mockUseLeaderboardSearch.mockReset()
  })

  it("opens from the plain trigger label and selects a role", async () => {
    const user = userEvent.setup()
    const setFilters = setupSearch([])

    renderWithProviders(<RoleFilterMenu facets={FACETS} />)
    await user.click(screen.getByRole("button", { name: "Role" }))
    await user.click(await screen.findByRole("menuitemradio", { name: "Backend" }))

    expect(setFilters).toHaveBeenCalledWith({ positions: ["Backend"] })
  })

  it("includes the selected role in the trigger label and resets to all roles", async () => {
    const user = userEvent.setup()
    const setFilters = setupSearch(["Backend"])

    renderWithProviders(<RoleFilterMenu facets={FACETS} />)
    await user.click(screen.getByRole("button", { name: "Role: Backend" }))
    await user.click(await screen.findByRole("menuitemradio", { name: "All roles" }))

    expect(setFilters).toHaveBeenCalledWith({ positions: [] })
  })
})
