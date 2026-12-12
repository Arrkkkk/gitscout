import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { UNKNOWN_COUNTRY } from "@/constants/player-country.constants"
import type { CountryFilter } from "@/constants/player-country.constants"

import { useLeaderboardSearch } from "@/hooks/use-leaderboard-search"

import { CountryFilterMenu } from "@/features/leaderboard/components/CountryFilterMenu"
import { renderWithProviders } from "@/test/render"

vi.mock("@/hooks/use-leaderboard-search", () => ({
  useLeaderboardSearch: vi.fn()
}))

const mockUseLeaderboardSearch = vi.mocked(useLeaderboardSearch)

const FACETS = {
  countries: [{ country: "TR" as const, count: 120 }],
  unknownCountry: 8,
  countryTotal: 128
}

function setupSearch(country: CountryFilter | undefined) {
  const setFilters = vi.fn()
  mockUseLeaderboardSearch.mockReturnValue({
    search: {},
    filters: {
      positions: [],
      rarities: [],
      country,
      language: undefined,
      star: false,
      verified: false
    },
    extraColumns: [],
    hiddenColumns: [],
    update: vi.fn(),
    setFilters
  } as unknown as ReturnType<typeof useLeaderboardSearch>)
  return setFilters
}

describe("CountryFilterMenu", () => {
  beforeEach(() => {
    mockUseLeaderboardSearch.mockReset()
  })

  it("includes the selected country or unknown label in the trigger's accessible name", async () => {
    const user = userEvent.setup()
    const setFilters = setupSearch(undefined)

    const { rerender } = renderWithProviders(<CountryFilterMenu facets={FACETS} />)
    const trigger = screen.getByRole("button", { name: "Country" })
    expect(trigger).toBeInTheDocument()

    await user.click(trigger)
    await user.click(await screen.findByRole("menuitemradio", { name: /Türkiye/ }))
    expect(setFilters).toHaveBeenCalledWith({ country: "TR" })

    setupSearch("TR")
    rerender(<CountryFilterMenu facets={FACETS} />)
    expect(screen.getByRole("button", { name: "Country: Türkiye" })).toBeInTheDocument()

    setupSearch(UNKNOWN_COUNTRY)
    rerender(<CountryFilterMenu facets={FACETS} />)
    expect(screen.getByRole("button", { name: "Country: Unknown" })).toBeInTheDocument()
  })
})
