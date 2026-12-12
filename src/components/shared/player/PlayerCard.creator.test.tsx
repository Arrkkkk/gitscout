import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider
} from "@tanstack/react-router"
import { screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import type { ListPlayer } from "@/types/player.types"
import { CREATOR_CARD_BY_ID } from "@/constants/creator-cards.constants"

import { toFallbackCreatorPlayer } from "@/helpers/card/creator-card"

import { MiniPlayerCard } from "@/components/shared/player/MiniPlayerCard"
import { OgPlayerCard } from "@/components/shared/player/OgPlayerCard"
import { OgPlayerCardMedium } from "@/components/shared/player/OgPlayerCardMedium"
import { PlayerCard } from "@/components/shared/player/PlayerCard"
import { PlayerCardMedium } from "@/components/shared/player/PlayerCardMedium"
import { renderWithProviders } from "@/test/render"

const linus: ListPlayer = {
  ...toFallbackCreatorPlayer(CREATOR_CARD_BY_ID.torvalds),
  rarity: "gold"
}

describe("creator card overrides", () => {
  it("overrides default rarity card face on PlayerCard and PlayerCardMedium", () => {
    const { container } = renderWithProviders(
      <>
        <PlayerCard player={linus} />
        <PlayerCardMedium player={linus} />
      </>
    )

    const cards = container.querySelectorAll('figure[data-creator="torvalds"]')
    expect(cards).toHaveLength(2)
    expect(cards[0]).toHaveTextContent("Linux & Git")
    expect(cards[0]).toHaveTextContent("Creator of Linux & Git")
  })

  it("keeps explicit showcase occasions untouched when explicitly passed", () => {
    const { container } = renderWithProviders(<PlayerCard player={linus} occasion="birthday" />)

    const figure = container.querySelector('figure[data-occasion="birthday"]')
    expect(figure).toBeInTheDocument()
    expect(figure).not.toHaveAttribute("data-creator")
  })

  it("applies creator theme on MiniPlayerCard", async () => {
    const rootRoute = createRootRoute({ component: () => <MiniPlayerCard player={linus} /> })
    const router = createRouter({
      routeTree: rootRoute,
      history: createMemoryHistory({ initialEntries: ["/"] })
    })
    renderWithProviders(<RouterProvider router={router} />)

    const link = await screen.findByRole("link", { name: /Linus Torvalds/i })
    expect(link).toHaveAttribute("data-creator", "torvalds")
  }, 15_000)

  it("applies creator palette and chip on OG full and medium cards", () => {
    const { container } = renderWithProviders(
      <>
        <OgPlayerCard player={linus} avatar={null} />
        <OgPlayerCardMedium player={linus} avatar={null} />
      </>
    )

    expect(container).toHaveTextContent("LINUX & GIT")
    expect(container).toHaveTextContent("Creator of Linux & Git")
  })
})
