import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import type { League, LeagueMember } from "@/types/league.types"

import { OgLeagueImage } from "@/features/og/components/OgLeagueImage"
import * as m from "@/paraglide/messages.js"

function member(index: number, points: number | null): LeagueMember {
  return {
    login: `dev${index}`,
    player: { name: `Dev ${index}`, rarity: "gold" },
    points,
    rank: index
  } as unknown as LeagueMember
}

function league(count: number, full = false): League {
  return {
    code: "abcdefghjk",
    name: "Friends",
    ownerLogin: "dev1",
    successor: null,
    month: "2026-12-01",
    daysLeft: 28,
    full,
    members: Array.from({ length: count }, (_, index) => member(index + 1, 100 - index)),
    champions: [],
    pastChampions: []
  }
}

const avatars = (count: number) => Array.from({ length: count }, () => null)

describe("OgLeagueImage", () => {
  it("shows the top five by name and the rest only as faces", () => {
    render(<OgLeagueImage league={league(8)} avatars={avatars(8)} />)
    expect(screen.getByText("Dev 5")).toBeInTheDocument()
    expect(screen.queryByText("Dev 6")).not.toBeInTheDocument()
    expect(screen.getByText("Friends")).toBeInTheDocument()
  })

  it("offers the free seat as a table row while the table has room", () => {
    render(<OgLeagueImage league={league(3)} avatars={avatars(3)} />)
    expect(screen.getByText(m.league_empty_seat())).toBeInTheDocument()
  })

  it("moves the free seat to the faces once the table is full, and drops it in a full league", () => {
    const { unmount } = render(<OgLeagueImage league={league(8)} avatars={avatars(8)} />)
    expect(screen.queryByText(m.league_empty_seat())).not.toBeInTheDocument()
    unmount()
    render(<OgLeagueImage league={league(20, true)} avatars={avatars(20)} />)
    expect(screen.queryByText(m.league_empty_seat())).not.toBeInTheDocument()
  })

  it("draws no crown or points before anyone has scored", () => {
    const empty = { ...league(2), members: [member(1, null), member(2, null)] }
    render(<OgLeagueImage league={empty} avatars={avatars(2)} />)
    expect(screen.getAllByText("—")).toHaveLength(2)
  })
})
