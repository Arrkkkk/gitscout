import { screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import type { ListPlayer } from "@/types/player.types"
import { CREATOR_CARD_BY_ID } from "@/constants/creator-cards.constants"

import { toFallbackCreatorPlayer } from "@/helpers/card/creator-card"

import { BitmapText } from "@/components/shared/player/BitmapText"
import { PlayerCard } from "@/components/shared/player/PlayerCard"
import { renderWithProviders } from "@/test/render"

const player: ListPlayer = {
  ...toFallbackCreatorPlayer(CREATOR_CARD_BY_ID.torvalds),
  name: "Ömer Gülçiçek",
  login: "omergulcicek",
  rarity: "gold"
}

describe("style cards", () => {
  it("draws the pixel card instead of the regular frame", () => {
    const { container } = renderWithProviders(<PlayerCard player={player} occasion="pixel" />)
    expect(container.querySelector(".scout-card")).toBeNull()
    // The drawing is decorative; the caption tells screen readers what the card shows.
    expect(container.querySelector("figcaption")).toHaveTextContent("Ömer Gülçiçek")
    expect(container.querySelector('svg[aria-label="Ömer Gülçiçek"]')).not.toBeNull()
    expect(container.querySelector('svg[aria-label="@omergulcicek"]')).not.toBeNull()
  })

  it("draws the LEGO card with the name and stats as text", () => {
    const { container } = renderWithProviders(<PlayerCard player={player} occasion="lego" />)
    expect(container.querySelector(".scout-card")).toBeNull()
    expect(container).toHaveTextContent("Ömer Gülçiçek")
    expect(container).toHaveTextContent("@omergulcicek")
    expect(container).toHaveTextContent("gitscout.io")
  })
})

describe("BitmapText", () => {
  it("draws letters as blocks, Turkish accents included", () => {
    const { container } = renderWithProviders(
      <BitmapText text="Çiğ" scale={2} color="#fff" locale="tr" />
    )
    expect(screen.getByRole("img", { name: "Çiğ" })).toBeInTheDocument()
    expect(container.querySelectorAll("rect").length).toBeGreaterThan(10)
  })

  it("falls back to plain text for letters the font can't draw", () => {
    renderWithProviders(<BitmapText text="林纳斯" scale={2} color="#fff" locale="en" />)
    expect(screen.queryByRole("img")).toBeNull()
    expect(screen.getByText("林纳斯")).toBeInTheDocument()
  })
})
