import { screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { HallOfFameBadge } from "@/features/players/components/HallOfFameBadge"
import { renderWithProviders } from "@/test/render"

describe("HallOfFameBadge", () => {
  it("links to the Hall of Fame page", async () => {
    renderWithProviders(<HallOfFameBadge />, {
      route: { path: "/{-$lang}/u/$username" },
      initialPath: "/u/torvalds"
    })

    const link = await screen.findByRole("link", { name: "Hall of Fame" })
    expect(link).toHaveAttribute("href", "/hall-of-fame")
  })
})
