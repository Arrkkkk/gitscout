import { screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { ListPlayer, RisersPageData } from "@/types/player.types"

import { RisersPage } from "@/features/leaderboard/components/RisersPage"
import { getRisers } from "@/api/home-top.functions"
import { renderWithProviders } from "@/test/render"

vi.mock("@/api/home-top.functions", () => ({
  getRisers: vi.fn()
}))

const mockGetRisers = vi.mocked(getRisers)

const makePlayer = (login: string, name: string, ovr: number): ListPlayer =>
  ({
    login,
    name,
    avatarUrl: `https://avatars.githubusercontent.com/${login}`,
    ovr,
    ovrExact: ovr,
    rarity: "gold",
    position: "Backend",
    club: ""
  }) as ListPlayer

function renderRisers() {
  return renderWithProviders(<RisersPage />, {
    route: { path: "/{-$lang}/risers" },
    initialPath: "/risers"
  })
}

describe("RisersPage", () => {
  beforeEach(() => {
    mockGetRisers.mockReset()
  })

  it("renders the empty state before any card's rating has risen", async () => {
    const empty: RisersPageData = {
      entries: [],
      total: 0,
      takenAt: null,
      previousAt: null,
      nextAt: "2026-12-07T00:00:00Z",
      weeks: [],
      week: null,
      fallback: false,
      live: { entries: [], since: null }
    }
    mockGetRisers.mockResolvedValue(empty)

    renderRisers()

    expect(await screen.findByRole("heading", { name: "Risers" })).toBeInTheDocument()
    expect(
      screen.getByText("No card's rating has risen yet. Check back on the 1st.")
    ).toBeInTheDocument()
    expect(screen.getByText(/Next update: Monday, December 7\./)).toBeInTheDocument()
    // Without a week to name there is no picker.
    expect(screen.queryByRole("combobox", { name: "Month" })).toBeNull()
  })

  it("groups risers by gain and names the shown period in the picker", async () => {
    const data: RisersPageData = {
      entries: [
        { player: makePlayer("ada", "Ada Dev", 91), before: 79, after: 91 },
        { player: makePlayer("linus", "Linus Dev", 89), before: 84, after: 89 },
        { player: makePlayer("grace", "Grace Dev", 85), before: 84, after: 85 }
      ],
      total: 3,
      previousAt: "2026-11-23T00:00:00Z",
      takenAt: "2026-11-30T00:00:00Z",
      nextAt: "2026-12-07T00:00:00Z",
      weeks: [
        { id: "2026-11-30", takenAt: "2026-11-30T00:00:00Z", previousAt: "2026-11-23T00:00:00Z" }
      ],
      week: "2026-11-30",
      fallback: false,
      live: { entries: [], since: null }
    }
    mockGetRisers.mockResolvedValue(data)

    renderRisers()

    expect(await screen.findByRole("heading", { name: "+10 or more" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "+5 to +9" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "+1" })).toBeInTheDocument()
    expect(screen.queryByRole("heading", { name: "+2 to +4" })).toBeNull()

    expect(screen.getByRole("combobox", { name: "Month" })).toHaveTextContent(
      "November 23 – November 29"
    )
    // The picker names the week, so the line below keeps only the schedule.
    expect(screen.queryByText("November 23 to November 29")).toBeNull()
    expect(screen.getByText(/Next update: Monday, December 7\./)).toBeInTheDocument()
    expect(screen.queryByText(/latest week with risers is shown/)).toBeNull()
    expect(screen.getByText("79 → 91")).toBeInTheDocument()
    expect(screen.getByText("84 → 89")).toBeInTheDocument()
    expect(screen.getByText("84 → 85")).toBeInTheDocument()
  })
  it("shows verified owners' gains so far next to the newest week", async () => {
    const data: RisersPageData = {
      entries: [{ player: makePlayer("ada", "Ada Dev", 91), before: 79, after: 91 }],
      total: 1,
      previousAt: "2026-11-23T00:00:00Z",
      takenAt: "2026-11-30T00:00:00Z",
      nextAt: "2026-12-07T00:00:00Z",
      weeks: [
        { id: "2026-11-30", takenAt: "2026-11-30T00:00:00Z", previousAt: "2026-11-23T00:00:00Z" }
      ],
      week: "2026-11-30",
      fallback: false,
      live: {
        entries: [
          {
            player: { ...makePlayer("grace", "Grace Dev", 86), verified: true },
            before: 85,
            after: 86
          }
        ],
        since: "2026-11-30T00:00:00Z"
      }
    }
    mockGetRisers.mockResolvedValue(data)

    renderRisers()

    expect(
      await screen.findByRole("heading", { name: "Verified accounts · this month" })
    ).toBeInTheDocument()
    expect(screen.getByText(/rose since the November 30 update/)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Get your card verified" })).toBeInTheDocument()
    expect(screen.getByText("85 → 86")).toBeInTheDocument()
    // Only the verified card wears the check in its corner.
    expect(screen.getAllByRole("img", { name: "Verified account" })).toHaveLength(1)
    expect(screen.getByRole("heading", { level: 2, name: "+10 or more" })).toBeInTheDocument()
  })
})
