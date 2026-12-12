import { screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { RECAP_YEAR } from "@/constants/recap.constants"

import { RecapPreviewPanel } from "@/features/players/components/RecapPreviewPanel"
import { renderWithProviders } from "@/test/render"

describe("RecapPreviewPanel", () => {
  it("links to the player's recap story and keeps snow decoration hidden from screen readers", async () => {
    const { container } = renderWithProviders(<RecapPreviewPanel login="octocat" />, {
      route: { path: "/{-$lang}" },
      initialPath: "/"
    })

    const link = await screen.findByRole("link", { name: new RegExp(`The ${RECAP_YEAR} recap`) })
    expect(link).toHaveAttribute("href", "/u/octocat/recap")
    expect(link).toHaveTextContent("Watch")

    const snowLayer = container.querySelector('[aria-hidden="true"] .recap-snow-flake')
    expect(snowLayer).not.toBeNull()
    expect(container.querySelectorAll(".recap-snow-flake")).toHaveLength(18)
  })
})
