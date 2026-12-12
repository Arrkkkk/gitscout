import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { Language } from "@/constants/language.constants"

import { useLeaderboardSearch } from "@/hooks/use-leaderboard-search"

import { LanguageFilterMenu } from "@/features/leaderboard/components/LanguageFilterMenu"
import { renderWithProviders } from "@/test/render"

vi.mock("@/hooks/use-leaderboard-search", () => ({
  useLeaderboardSearch: vi.fn()
}))

const mockUseLeaderboardSearch = vi.mocked(useLeaderboardSearch)

const FACETS = {
  languages: [
    { language: "TypeScript" as Language, count: 420 },
    { language: "Python" as Language, count: 310 }
  ],
  languageTotal: 730
}

function setupSearch(language: Language | undefined) {
  const setFilters = vi.fn()
  mockUseLeaderboardSearch.mockReturnValue({
    search: {},
    filters: {
      positions: [],
      rarities: [],
      country: undefined,
      language,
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

describe("LanguageFilterMenu", () => {
  beforeEach(() => {
    mockUseLeaderboardSearch.mockReset()
  })

  it("opens from the plain trigger label and selects a language", async () => {
    const user = userEvent.setup()
    const setFilters = setupSearch(undefined)

    renderWithProviders(<LanguageFilterMenu facets={FACETS} />)
    await user.click(screen.getByRole("button", { name: "Programming language" }))
    await user.click(await screen.findByRole("menuitemradio", { name: /TypeScript/ }))

    expect(setFilters).toHaveBeenCalledWith({ language: "TypeScript" })
  })

  it("includes the selected language in the trigger label and resets to all languages", async () => {
    const user = userEvent.setup()
    const setFilters = setupSearch("TypeScript")

    renderWithProviders(<LanguageFilterMenu facets={FACETS} />)
    await user.click(screen.getByRole("button", { name: "Programming language: TypeScript" }))
    await user.click(await screen.findByRole("menuitemradio", { name: /All languages/ }))

    expect(setFilters).toHaveBeenCalledWith({ language: undefined })
  })
})
