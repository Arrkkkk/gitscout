import { fireEvent, screen } from "@testing-library/react"
import { expect, it } from "vitest"

import { WeeklyLine } from "@/features/players/components/WeeklyLine"
import { renderWithProviders } from "@/test/render"

it("draws the weekly line and names the hovered week", () => {
  renderWithProviders(<WeeklyLine totals={[0, 2, 5]} />)

  const chart = screen.getByRole("img")
  chart.getBoundingClientRect = () => ({ left: 0, width: 100 }) as DOMRect
  fireEvent.pointerMove(chart, { clientX: 100 })

  expect(screen.getByText(/this week · 5/i)).toBeInTheDocument()
})

it("draws a flat baseline for a year without contributions", () => {
  renderWithProviders(<WeeklyLine totals={[0, 0, 0]} />)

  expect(
    screen.getByRole("img", { name: /no contributions in the past year/i })
  ).toBeInTheDocument()
})
