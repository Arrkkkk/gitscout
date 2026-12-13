import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import type { ListPlayer } from "@/types/player.types"

import { RecapLanding } from "@/features/recaps/components/RecapLanding"
import type { RecapLandingData } from "@/api/recap-landing.functions"
import { renderWithProviders } from "@/test/render"

const card = (login: string, name: string) => ({ login, name, rarity: "gold" }) as ListPlayer

const OWN = card("octocat", "The Octocat")
const FEATURED = [card("hourcard", "Card Of The Hour"), card("octocat", "The Octocat")]

const LANDING: RecapLandingData = {
  featured: { world: FEATURED, tr: FEATURED },
  examples: [card("verifieddev", "Verified Dev")],
  total: 1700,
  countries: { top: [], total: 0 }
}

vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<Record<string, unknown>>()),
  useSuspenseQuery: () => ({ data: LANDING })
}))
vi.mock("@/features/recaps/components/SeasonSnow", () => ({ SeasonSnow: () => null }))
vi.mock("@/features/recaps/components/SnowyCard", () => ({
  SnowyCard: ({ player }: { player: ListPlayer }) => <p data-testid="card">{player.name}</p>
}))
vi.mock("@/components/shared/AddPlayerForm", () => ({
  AddPlayerForm: (props: { source: string; destination: string; submitLabel: string }) => (
    <form data-testid="form" data-source={props.source} data-destination={props.destination}>
      <button type="submit">{props.submitLabel}</button>
    </form>
  )
}))

function renderLanding(entry: Parameters<typeof RecapLanding>[0]["entry"]) {
  return renderWithProviders(<RecapLanding entry={entry} />, {
    route: { path: "/{-$lang}/recap" },
    initialPath: "/recap"
  })
}

describe("RecapLanding", () => {
  it("signed out: the username box leads to the recap, beside the card of the hour", async () => {
    renderLanding(null)
    const form = await screen.findByTestId("form")
    expect(form).toHaveAttribute("data-destination", "recap")
    expect(form).toHaveAttribute("data-source", "recap")
    expect(screen.getByRole("button", { name: "Watch the recap" })).toBeInTheDocument()
    expect(screen.getByTestId("card")).toHaveTextContent("Card Of The Hour")
    expect(screen.queryByRole("link", { name: "Watch my recap" })).toBeNull()
  })

  it("lets visitors try a verified account's recap and points to the GitHub repo", async () => {
    renderLanding(null)
    const example = await screen.findByRole("link", { name: "Open the recap of Verified Dev" })
    expect(example).toHaveAttribute("href", "/u/verifieddev/recap")
    expect(screen.getByRole("link", { name: /GitHub/ })).toBeInTheDocument()
  })

  it("signed in with a card: their card in the box, a button that plays their recap, and a magnifier back to the box", async () => {
    renderLanding({ login: "octocat", card: OWN })
    const watch = await screen.findByRole("link", { name: "Watch my recap" })
    expect(watch).toHaveAttribute("href", "/u/octocat/recap")
    expect(screen.getByTestId("card")).toHaveTextContent("The Octocat")
    expect(screen.queryByTestId("form")).toBeNull()
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Your 2026 recap is ready")
    // The featured card is still one "Another card" away, without the person's own card twice.
    expect(screen.getByRole("button", { name: /Another card/ })).toBeInTheDocument()

    await userEvent.setup().click(screen.getByRole("button", { name: "Look up another card" }))
    expect(screen.getByTestId("form")).toBeInTheDocument()
    expect(screen.queryByRole("link", { name: "Watch my recap" })).toBeNull()
  })

  it("signed in without a card: the same box makes the card on the way", async () => {
    renderLanding({ login: "newdev", card: null })
    expect(await screen.findByTestId("form")).toBeInTheDocument()
    expect(screen.queryByRole("link", { name: "Watch my recap" })).toBeNull()
    expect(screen.getByTestId("card")).toHaveTextContent("Card Of The Hour")
  })
})
