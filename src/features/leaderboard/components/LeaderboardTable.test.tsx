import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { leaderboardSearchSchema } from "@/schemas/leaderboard-search.schema"

import { LeaderboardTable } from "@/features/leaderboard/components/LeaderboardTable"

vi.mock("@/hooks/use-leaderboard-search", () => ({
  useLeaderboardSearch: () => ({ search: leaderboardSearchSchema.parse({}), update: vi.fn() })
}))
vi.mock("@/hooks/use-viewer", () => ({ useViewer: () => ({ data: undefined }) }))

describe("LeaderboardTable headers", () => {
  it("speak the full name of abbreviated columns once", () => {
    render(<LeaderboardTable players={[]} extraColumns={["stars", "trend"]} />)

    expect(screen.getByRole("button", { name: "RATING Rating" })).toBeInTheDocument()
    // The short and full names match, so it isn't read twice.
    expect(screen.getByRole("button", { name: "Stars" })).toBeInTheDocument()
    expect(
      screen.getByRole("columnheader", { name: "Lang Programming language" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("columnheader", { name: "Trend Trend (last 6 months)" })
    ).toBeInTheDocument()
  })

  it("has no change column: the change sits under the rank", () => {
    render(<LeaderboardTable players={[]} />)
    expect(screen.queryByRole("columnheader", { name: /^Change/ })).not.toBeInTheDocument()
  })
})
