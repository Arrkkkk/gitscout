import { screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import type { Stat, StatKey } from "@/types/player.types"

import { computeArchetype } from "@/helpers/scoring/archetype"
import { PART_SCORERS, withPartCount } from "@/helpers/scoring/compute-stats"
import type { ScoredPartId } from "@/helpers/scoring/compute-stats"
import { computeOvr } from "@/helpers/scoring/score-player"

import { ScoutNote } from "@/features/players/components/ScoutNote"
import { renderWithProviders } from "@/test/render"

vi.mock("@/features/players/api/repo-checks.functions", () => ({
  getRepoChecks: () =>
    Promise.resolve({
      repos: [{ name: "engine", stars: 3, missing: ["license"] }],
      documenterNeed: null
    })
}))

/** A stat scored from its count by the real part scorer, as the card stores it. */
function scored(summary: Stat["summary"], id: ScoredPartId, count: number): Stat {
  const base: Stat = { key: summary.key, value: 0, raw: 0, summary, parts: [PART_SCORERS[id](0)] }
  return withPartCount(base, id, count)
}

const respect = withPartCount(
  {
    key: "rep",
    value: 0,
    raw: 0,
    summary: { key: "rep", prs: 9, reviews: 0 },
    parts: [PART_SCORERS.rep_prs(0), PART_SCORERS.rep_reviews(0)]
  },
  "rep_prs",
  9
)

const stats: Record<StatKey, Stat> = {
  act: scored({ key: "act", contributions: 1776 }, "act_contributions", 1776),
  imp: scored({ key: "imp", stars: 210, forks: 40 }, "imp_stars", 210),
  com: scored({ key: "com", followers: 258 }, "com_followers", 258),
  rep: respect,
  con: scored({ key: "con", days: 127, streak: 14 }, "con_days", 127),
  exp: scored({ key: "exp", years: 8, contributions: 3880 }, "act_contributions", 3880)
}

const base = {
  login: "ada",
  stats,
  isOwner: false,
  peers: null,
  weeklyTotals: [],
  topRepos: [{ fullName: "ada/engine", stars: 210, forks: 40, language: "C", isOrg: false }],
  repoCount: 4
}

describe("ScoutNote", () => {
  it("gives a silver card near gold its gaps and the ways to gold, nothing else", () => {
    const ovr = computeOvr(stats)
    renderWithProviders(
      <ScoutNote {...base} archetype={computeArchetype(stats, "silver")} ovr={ovr} />
    )

    expect(screen.getByRole("heading", { name: "To work on" })).toBeInTheDocument()
    expect(screen.getByText("Gold card: 73 → 75")).toBeInTheDocument()
    // Within reach of the next tier, the ways there are the one next step; goals would say it twice.
    expect(screen.queryByRole("heading", { name: "Goals" })).not.toBeInTheDocument()
    expect(screen.queryByRole("heading", { name: "Strengths" })).not.toBeInTheDocument()
  })

  it("gives a card further from the next tier a few weeks' goals", () => {
    renderWithProviders(
      <ScoutNote {...base} archetype={computeArchetype(stats, "silver")} ovr={68} />
    )

    expect(screen.getByRole("heading", { name: "Goals" })).toBeInTheDocument()
    expect(screen.getAllByText(/more active days in the past year$/)).toHaveLength(1)
  })

  it("only praises a top card", () => {
    renderWithProviders(
      <ScoutNote {...base} archetype={computeArchetype(stats, "gold")} ovr={88} />
    )

    // The praise reads straight under "Scout note", with no second heading.
    expect(screen.getByText(/keeping this pace is enough/)).toBeInTheDocument()
    expect(screen.getAllByRole("heading")).toHaveLength(1)
    expect(screen.getByText("engine")).toBeInTheDocument()
    expect(screen.queryByRole("heading", { name: "Goals" })).not.toBeInTheDocument()
    expect(screen.queryByRole("heading", { name: "To work on" })).not.toBeInTheDocument()
  })

  it("gives a card under 50 first steps instead of goals", () => {
    renderWithProviders(
      <ScoutNote {...base} repoCount={0} archetype={computeArchetype(stats, "bronze")} ovr={45} />
    )

    expect(screen.getByRole("heading", { name: "First steps" })).toBeInTheDocument()
    expect(screen.getByText(/No public repo with code yet/)).toBeInTheDocument()
    expect(screen.queryByRole("heading", { name: "Goals" })).not.toBeInTheDocument()
  })

  it("renders nothing while the rating is hidden and there is nothing else to say", () => {
    const { container } = renderWithProviders(
      <ScoutNote {...base} archetype={{ rarity: "bronze", strengths: [], growth: [] }} ovr={null} />
    )

    expect(container).toBeEmptyDOMElement()
  })

  it("names an organisation's repo as one the top card contributed to", () => {
    renderWithProviders(
      <ScoutNote
        {...base}
        topRepos={[
          { fullName: "org/framework", stars: 9000, forks: 1, language: null, isOrg: true }
        ]}
        archetype={computeArchetype(stats, "gold")}
        ovr={88}
      />
    )

    expect(screen.getByText(/contributed to/)).toHaveTextContent("org/framework")
  })

  it("shows the owner what their repos lack", async () => {
    renderWithProviders(
      <ScoutNote {...base} isOwner archetype={computeArchetype(stats, "gold")} ovr={88} />
    )

    expect(
      await screen.findByRole("heading", { name: "Missing from your repos" })
    ).toBeInTheDocument()
  })
})
