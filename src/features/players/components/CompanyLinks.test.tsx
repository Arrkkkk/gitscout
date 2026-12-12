import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider
} from "@tanstack/react-router"
import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import type { ProfileCompany } from "@/types/league.types"

import { CompanyLinks } from "@/features/players/components/CompanyLinks"
import { renderWithProviders } from "@/test/render"

function renderLinks(companies: ProfileCompany[]) {
  const rootRoute = createRootRoute({ component: () => <CompanyLinks companies={companies} /> })
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: ["/u/ada"] })
  })
  return renderWithProviders(<RouterProvider router={router} />)
}

describe("CompanyLinks", () => {
  it("offers the league page and the GitHub account of a company with a league", async () => {
    const user = userEvent.setup()
    renderLinks([{ name: "Acme", org: "acme", logo: null, slug: "acme" }])

    await user.click(await screen.findByRole("button", { name: /Acme/ }))

    const items = await screen.findAllByRole("menuitem")
    expect(items[0]).toHaveAttribute("href", "/league/c/acme")
    expect(items[1]).toHaveAttribute("href", "https://github.com/acme")
  })

  it("links a company with only an account to GitHub", async () => {
    renderLinks([{ name: "Acme", org: "acme", logo: null, slug: null }])
    expect(await screen.findByRole("link", { name: /Acme/ })).toHaveAttribute(
      "href",
      "https://github.com/acme"
    )
  })

  it("shows a plain name as text", async () => {
    renderLinks([{ name: "Plain Name", org: null, logo: null, slug: null }])
    expect(await screen.findByText("Plain Name")).toBeInTheDocument()
    expect(screen.queryByRole("link")).not.toBeInTheDocument()
  })
})
