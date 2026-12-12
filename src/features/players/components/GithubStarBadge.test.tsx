import { screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { GithubStarBadge } from "@/features/players/components/GithubStarBadge"
import { renderWithProviders } from "@/test/render"

describe("GithubStarBadge", () => {
  it("links to the GitHub Stars showcase page", async () => {
    renderWithProviders(<GithubStarBadge />, {
      route: { path: "/{-$lang}/u/$username" },
      initialPath: "/u/antfu"
    })

    const link = await screen.findByRole("link", { name: "GitHub Star" })
    expect(link).toHaveAttribute("href", "/github-stars")
  })
})
