import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { LeaderboardResultStatus } from "@/features/leaderboard/components/LeaderboardResultStatus"

describe("LeaderboardResultStatus", () => {
  it("announces the total when nothing is filtered", () => {
    render(<LeaderboardResultStatus matched={42} total={42} />)
    expect(screen.getByRole("status")).toHaveTextContent("42 developers")
  })

  it("announces the filtered count against the total", () => {
    render(<LeaderboardResultStatus matched={7} total={42} />)
    expect(screen.getByRole("status")).toHaveTextContent("7 / 42 developers")
  })

  it("announces the empty message when no developer matches", () => {
    render(<LeaderboardResultStatus matched={0} total={42} />)
    const status = screen.getByRole("status")
    expect(status).toHaveTextContent("No developers match these filters.")
    expect(status).toHaveTextContent("0 / 42 developers")
  })
})
