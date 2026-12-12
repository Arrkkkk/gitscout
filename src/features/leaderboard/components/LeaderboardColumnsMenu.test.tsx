import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { ExtraColumn, HideableColumn } from "@/schemas/leaderboard-search.schema"

import { useLeaderboardSearch } from "@/hooks/use-leaderboard-search"

import { LeaderboardColumnsMenu } from "@/features/leaderboard/components/LeaderboardColumnsMenu"
import { renderWithProviders } from "@/test/render"

vi.mock("@/hooks/use-leaderboard-search", () => ({
  useLeaderboardSearch: vi.fn()
}))

const mockUseLeaderboardSearch = vi.mocked(useLeaderboardSearch)

function setupColumns(extraColumns: ExtraColumn[], hiddenColumns: HideableColumn[] = []) {
  const toggleColumn = vi.fn()
  const toggleHidden = vi.fn()
  mockUseLeaderboardSearch.mockReturnValue({
    search: {},
    filters: {
      positions: [],
      rarities: [],
      country: undefined,
      language: undefined,
      star: false,
      verified: false,
      hallOfFame: false,
      team: false
    },
    extraColumns,
    hiddenColumns,
    update: vi.fn(),
    setFilters: vi.fn(),
    toggleColumn,
    toggleHidden
  } as unknown as ReturnType<typeof useLeaderboardSearch>)
  return { toggleColumn, toggleHidden }
}

describe("LeaderboardColumnsMenu", () => {
  beforeEach(() => {
    mockUseLeaderboardSearch.mockReset()
  })

  it("toggles basic hideable columns and hides badge on default extra columns", async () => {
    const user = userEvent.setup()
    const { toggleHidden } = setupColumns(["trend"], ["stats"])

    renderWithProviders(<LeaderboardColumnsMenu />)

    const trigger = screen.getByRole("button", { name: "Columns" })
    expect(trigger).toBeInTheDocument()

    await user.click(trigger)
    const roleItem = await screen.findByRole("menuitemcheckbox", { name: "Role" })
    const statsItem = screen.getByRole("menuitemcheckbox", { name: "Stats" })
    expect(roleItem).toHaveAttribute("aria-checked", "true")
    expect(statsItem).toHaveAttribute("aria-checked", "false")

    await user.click(roleItem)
    expect(toggleHidden).toHaveBeenCalledWith("role", false)
  })

  it("shows custom count badge and disables unselected extra columns at MAX_EXTRA_COLUMNS", async () => {
    const user = userEvent.setup()
    const { toggleColumn } = setupColumns(["stars", "followers", "trend"])

    renderWithProviders(<LeaderboardColumnsMenu />)

    const trigger = screen.getByRole("button", { name: /^Columns/ })
    expect(trigger).toHaveTextContent("3")
    await user.click(trigger)

    const starsItem = await screen.findByRole("menuitemcheckbox", { name: "Stars" })
    const viewsItem = screen.getByRole("menuitemcheckbox", { name: /Profile views/ })
    expect(starsItem).toHaveAttribute("aria-checked", "true")
    expect(viewsItem).toHaveAttribute("aria-disabled", "true")

    await user.click(starsItem)
    expect(toggleColumn).toHaveBeenCalledWith("stars", false)
  })

  it("offers the rank change among the basic columns", async () => {
    const user = userEvent.setup()
    const { toggleHidden, toggleColumn } = setupColumns(["trend"])

    renderWithProviders(<LeaderboardColumnsMenu />)
    await user.click(screen.getByRole("button", { name: /^Columns/ }))

    const changeItem = await screen.findByRole("menuitemcheckbox", { name: "Change" })
    expect(changeItem).toHaveAttribute("aria-checked", "true")
    await user.click(changeItem)
    expect(toggleHidden).toHaveBeenCalledWith("change", false)
    expect(toggleColumn).not.toHaveBeenCalled()
  })
})
