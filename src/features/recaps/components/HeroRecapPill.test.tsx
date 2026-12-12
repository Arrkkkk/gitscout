import { screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { RECAP_YEAR } from "@/constants/recap.constants"

import { HeroRecapPill } from "@/features/recaps/components/HeroRecapPill"
import { renderWithProviders } from "@/test/render"

describe("HeroRecapPill", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it("links to the localized recap page with the current recap year and new badge", async () => {
    renderWithProviders(<HeroRecapPill />, {
      route: { path: "/{-$lang}" },
      initialPath: "/"
    })

    const link = await screen.findByRole("link", { name: new RegExp(`${RECAP_YEAR} recap`) })
    expect(link).toHaveAttribute("href", "/recap")
    expect(link).toHaveTextContent("New")
  })

  it("adds the kept card for signed-in visitors in the month after the year ends", async () => {
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date("2027-01-10T12:00:00Z"))
    renderWithProviders(<HeroRecapPill />, {
      route: { path: "/{-$lang}" },
      initialPath: "/"
    })

    const history = await screen.findByRole("link", { name: /2026 card is kept/ })
    expect(history).toHaveAttribute("href", "/history")
    expect(history).toHaveClass("hidden", "in-data-signed-in:inline-flex")
    expect(screen.getByRole("link", { name: /recap/ })).toHaveClass("in-data-signed-in:hidden")
  })
})
