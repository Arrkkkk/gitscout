import { screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import type { ListPlayer, TopEntry } from "@/types/player.types"

import { HomeTopCountries } from "@/features/leaderboard/components/HomeTopCountries"
import { renderWithProviders } from "@/test/render"

const makeLeader = (login: string, name: string, ovr: number): ListPlayer =>
  ({
    login,
    name,
    avatarUrl: `https://avatars.githubusercontent.com/${login}`,
    ovr,
    ovrExact: ovr,
    rarity: "icon"
  }) as ListPlayer

const COUNTRY_ENTRIES: TopEntry[] = [
  {
    kind: "country",
    country: "TR",
    slug: "turkiye",
    total: 320,
    leader: makeLeader("turkdev", "Ada Dev", 93),
    rarityCounts: { icon: 1, gold: 10, silver: 20, bronze: 30 }
  }
]

const LANGUAGE_ENTRIES: TopEntry[] = [
  {
    kind: "language",
    language: "TypeScript",
    slug: "typescript",
    total: 540,
    leader: makeLeader("tsdev", "Grace Dev", 91),
    rarityCounts: { icon: 1, gold: 10, silver: 20, bronze: 30 }
  }
]

function renderSection(countries: TopEntry[], languages: TopEntry[]) {
  return renderWithProviders(<HomeTopCountries countries={countries} languages={languages} />, {
    route: { path: "/{-$lang}" },
    initialPath: "/"
  })
}

describe("HomeTopCountries", () => {
  it("renders nothing when both lists are empty", () => {
    const { container } = renderSection([], [])
    expect(container.querySelector("section")).toBeNull()
  })

  it("switches between countries and languages while keeping the inactive grid hidden for crawlers", async () => {
    const user = userEvent.setup()
    const { container } = renderSection(COUNTRY_ENTRIES, LANGUAGE_ENTRIES)

    const heading = await screen.findByRole("heading", { name: "Top developers by country" })
    expect(heading).toBeInTheDocument()

    const countriesButton = screen.getByRole("button", { name: "Countries" })
    const languagesButton = screen.getByRole("button", { name: "Languages" })
    expect(countriesButton).toHaveAttribute("aria-pressed", "true")
    expect(languagesButton).toHaveAttribute("aria-pressed", "false")

    expect(screen.getByRole("link", { name: "All countries and languages" })).toHaveAttribute(
      "href",
      "/top"
    )
    expect(screen.getByRole("link", { name: /Türkiye/ })).toHaveAttribute("href", "/top/turkiye")

    // Both grids stay in the HTML so crawlers can follow every link.
    const [countriesList, languagesList] = Array.from(container.querySelectorAll("ul"))
    if (!countriesList || !languagesList) throw new Error("Expected two entry grids")
    expect(countriesList).not.toHaveAttribute("hidden")
    expect(languagesList).toHaveAttribute("hidden")

    await user.click(languagesButton)

    expect(screen.getByRole("heading", { name: "Top developers by language" })).toBeInTheDocument()
    expect(countriesButton).toHaveAttribute("aria-pressed", "false")
    expect(languagesButton).toHaveAttribute("aria-pressed", "true")
    expect(countriesList).toHaveAttribute("hidden")
    expect(languagesList).not.toHaveAttribute("hidden")
    expect(within(languagesList).getByRole("link", { name: /TypeScript/ })).toHaveAttribute(
      "href",
      "/top/typescript"
    )
  })

  it("hides the tab switch and renders languages directly when only languages are provided", async () => {
    renderSection([], LANGUAGE_ENTRIES)

    expect(
      await screen.findByRole("heading", { name: "Top developers by language" })
    ).toBeInTheDocument()
    expect(screen.queryByRole("group", { name: "Countries or languages" })).toBeNull()
    expect(screen.getByRole("link", { name: /TypeScript/ })).toHaveAttribute(
      "href",
      "/top/typescript"
    )
  })
})
