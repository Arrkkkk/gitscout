import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { RankChangeBadge } from "@/features/leaderboard/components/RankChangeBadge"

describe("RankChangeBadge", () => {
  it("speaks the direction, not just the color", () => {
    const { unmount } = render(<RankChangeBadge change={3} />)
    expect(screen.getByText("Up 3 since last month")).toBeInTheDocument()
    unmount()

    render(<RankChangeBadge change={-12} />)
    expect(screen.getByText("Down 12 since last month")).toBeInTheDocument()
  })
})
