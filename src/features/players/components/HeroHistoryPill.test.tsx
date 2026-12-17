import { screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { HeroHistoryPill } from "@/features/players/components/HeroHistoryPill"
import { renderWithProviders } from "@/test/render"

function renderPill() {
  return renderWithProviders(
    <>
      <HeroHistoryPill />
      <span>Rendered</span>
    </>,
    { route: { path: "/{-$lang}" }, initialPath: "/" }
  )
}

describe("HeroHistoryPill", () => {
  afterEach(() => vi.useRealTimers())

  it("announces the kept card to signed-in visitors in the month after the year ends", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-10T12:00:00Z") })
    renderPill()

    const history = await screen.findByRole("link", { name: /2026 card is kept/ })
    expect(history).toHaveAttribute("href", "/history")
    expect(history).toHaveClass("hidden", "in-data-signed-in:inline-flex")
  })

  it("draws nothing outside that month", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-18T12:00:00Z") })
    renderPill()

    await screen.findByText("Rendered")
    expect(screen.queryByRole("link")).toBeNull()
  })
})
