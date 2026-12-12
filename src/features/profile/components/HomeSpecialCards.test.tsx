import { screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { BIRTHDAY_OVR } from "@/helpers/birthday"
import { sampleListPlayers } from "@/helpers/sample-data"

import { HomeSpecialCards } from "@/features/profile/components/HomeSpecialCards"
import { renderWithProviders } from "@/test/render"

function renderSpecialCards(player = sampleListPlayers()[0] ?? null) {
  return renderWithProviders(<HomeSpecialCards player={player} />, {
    route: { path: "/{-$lang}" },
    initialPath: "/"
  })
}

describe("HomeSpecialCards", () => {
  it("renders nothing when no sample player is available", () => {
    const { container } = renderSpecialCards(null)
    expect(container.querySelector("section")).toBeNull()
  })

  it("leads with Halloween on English pages, leaves out the GitHub Star card and links to all cards", async () => {
    const first = sampleListPlayers().at(0)
    if (!first) throw new Error("Expected a sample player")
    const sample = { ...first, ovr: 86, ovrExact: 86, rarity: "gold" as const }
    renderSpecialCards(sample)

    expect(await screen.findByRole("heading", { name: "Special cards" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "All special cards" })).toHaveAttribute(
      "href",
      "/special-cards"
    )

    expect(screen.queryByRole("heading", { name: "GitHub Star card" })).toBeNull()

    const cards = screen.getAllByRole("figure")
    expect(cards).toHaveLength(4)
    expect(cards.map((card) => card.getAttribute("data-occasion"))).toEqual([
      "halloween",
      "new-year",
      "birthday",
      "programmers-day"
    ])
    expect(cards[2]).toHaveAttribute("data-rarity", "icon")
    expect(cards[2]).toHaveTextContent(String(BIRTHDAY_OVR))
  })
})
