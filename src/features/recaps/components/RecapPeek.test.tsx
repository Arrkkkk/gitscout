import { render, screen, within } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { RecapPeek } from "@/features/recaps/components/RecapPeek"

describe("RecapPeek", () => {
  it("names the six parts of the recap and plays at once where nothing can watch the screen", () => {
    render(<RecapPeek />)
    const section = screen.getByRole("region", { name: "What's in the recap" })
    const titles = within(section)
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent)
    expect(titles).toEqual([
      "Contributions",
      "People to learn from",
      "Longest streak",
      "Main languages",
      "Rank",
      "Summary card"
    ])
    // jsdom has no IntersectionObserver, so the drawings are released straight away.
    expect(section).toHaveAttribute("data-seen")
  })
})
