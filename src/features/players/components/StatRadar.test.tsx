import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeAll, describe, expect, it } from "vitest"

import type { ScoredPlayer } from "@/types/player.types"

import { StatRadar } from "@/features/players/components/StatRadar"

const STATS = {
  con: {
    key: "con",
    value: 70,
    raw: 70,
    summary: { key: "con", days: 200, streak: 30 },
    parts: [{ id: "con_days", points: 20.4, max: 40 }]
  },
  com: {
    key: "com",
    value: 50,
    raw: 50,
    summary: { key: "com", followers: 120 },
    parts: [{ id: "com_followers", points: 50, max: 100 }]
  },
  exp: {
    key: "exp",
    value: 60,
    raw: 60,
    summary: { key: "exp", years: 8, contributions: 900 },
    parts: [{ id: "exp_years", points: 30, max: 50 }]
  },
  rep: {
    key: "rep",
    value: 40,
    raw: 40,
    summary: { key: "rep", prs: 12, reviews: 5 },
    parts: [{ id: "rep_prs", points: 25, max: 60 }]
  },
  act: {
    key: "act",
    value: 80,
    raw: 80,
    summary: { key: "act", contributions: 640 },
    parts: [{ id: "act_contributions", points: 79.6, max: 100 }]
  },
  imp: {
    key: "imp",
    value: 30,
    raw: 30,
    summary: { key: "imp", stars: 15, forks: 3 },
    parts: [{ id: "imp_stars", points: 18, max: 70 }]
  }
} as unknown as ScoredPlayer["stats"]

describe("StatRadar", () => {
  beforeAll(() => {
    // jsdom has no ResizeObserver; the chart falls back to its server width.
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  })

  it("is a named group of axis buttons, not a single image", () => {
    render(<StatRadar stats={STATS} />)

    expect(screen.getByRole("group", { name: "Stat profile chart" })).toBeInTheDocument()
    expect(screen.queryByRole("img")).not.toBeInTheDocument()
    expect(screen.getAllByRole("button")).toHaveLength(6)

    const activity = screen.getByRole("button", { name: "Activity: 80" })
    expect(activity).toHaveAccessibleDescription(
      /640 contributions in the past year.*Contributions \(past year\) 80\/100/
    )
  })

  it("opens the tooltip on keyboard focus and closes it with Escape", async () => {
    const user = userEvent.setup()
    render(<StatRadar stats={STATS} />)

    await user.tab()
    expect(screen.getByRole("button", { name: "Consistency: 70" })).toHaveFocus()
    // The description holds the same words in one span, so an exact match is the tooltip.
    expect(
      screen.getByText("Active on 200 days in the past year, longest streak 30 days")
    ).toBeInTheDocument()

    await user.keyboard("{Escape}")
    expect(
      screen.queryByText("Active on 200 days in the past year, longest streak 30 days")
    ).not.toBeInTheDocument()

    await user.tab()
    expect(screen.getByRole("button", { name: "Community: 50" })).toHaveFocus()
    expect(screen.getByText("120 followers")).toBeInTheDocument()
  })
})
