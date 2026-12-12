import { screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { AboutBadgeExamples } from "@/features/content/components/AboutBadgeExamples"
import { renderWithProviders } from "@/test/render"

describe("AboutBadgeExamples", () => {
  it("renders the README preview frame with mini, medium, and full badge sizes", () => {
    renderWithProviders(<AboutBadgeExamples />)

    expect(screen.getByText("README.md")).toBeInTheDocument()

    expect(screen.getByText("Mini")).toBeInTheDocument()
    expect(screen.getByText("Overall rating and card tier")).toBeInTheDocument()
    expect(screen.getByText("Medium")).toBeInTheDocument()
    expect(screen.getByText("Adds your six stats")).toBeInTheDocument()
    expect(screen.getByText("Full card")).toBeInTheDocument()
    expect(screen.getByText("Your full developer card")).toBeInTheDocument()

    const miniImage = screen.getByRole("img", { name: /Sample mini badge: Gold card, rating \d+/ })
    expect(miniImage).toHaveAttribute("src", expect.stringContaining("data:image/svg+xml"))
  })
})
