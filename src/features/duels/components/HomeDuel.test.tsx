import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider
} from "@tanstack/react-router"
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import type { ListPlayer, ScoredPlayer, StatKey } from "@/types/player.types"

import { toListPlayer } from "@/helpers/list-player"

import { HomeDuel } from "@/features/duels/components/HomeDuel"

const stat = (key: StatKey, value: number) => ({
  key,
  value,
  raw: value,
  summary: { key: "com" as const, followers: 0 },
  parts: []
})

function makePlayer(
  login: string,
  name: string,
  ovr: number,
  values: Record<StatKey, number>
): ListPlayer {
  const full: ScoredPlayer = {
    login,
    name,
    avatarUrl: "https://avatars.githubusercontent.com/u/1?v=4",
    club: "",
    position: "Backend",
    positionBreakdown: { repoCount: 0, pythonAsData: false, roles: [], languages: [] },
    topRepos: [],
    ovr,
    ovrExact: ovr,
    rarity: "gold",
    title: { stat: "act", rarity: "gold", variant: 0 },
    archetype: { rarity: "gold", strengths: [], growth: [] },
    stats: {
      act: stat("act", values.act),
      imp: stat("imp", values.imp),
      com: stat("com", values.com),
      rep: stat("rep", values.rep),
      con: stat("con", values.con),
      exp: stat("exp", values.exp)
    },
    year: { commits: 200, prs: 20, reviews: 10, issues: 5, activeDays: 100, longestStreak: 14 },
    career: { followers: 100, stars: 500, contributions: 1000 },
    badges: [],
    fetchedAt: "2026-11-29T00:00:00Z"
  }
  return toListPlayer(full)
}

const ADA = makePlayer("ada", "Ada Lovelace", 94, {
  act: 96,
  imp: 88,
  com: 94,
  rep: 85,
  con: 92,
  exp: 87
})

const LINUS = makePlayer("linus", "Linus Torvalds", 92, {
  act: 90,
  imp: 95,
  com: 88,
  rep: 93,
  con: 89,
  exp: 94
})

const GRACE = makePlayer("grace", "Grace Hopper", 91, {
  act: 91,
  imp: 91,
  com: 91,
  rep: 84,
  con: 84,
  exp: 84
})

const ALAN = makePlayer("alan", "Alan Turing", 90, {
  act: 85,
  imp: 85,
  com: 85,
  rep: 90,
  con: 90,
  exp: 90
})

async function renderHomeDuel(players: ListPlayer[], pair?: ListPlayer[]) {
  const rootRoute = createRootRoute()
  const homeRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/{-$lang}/",
    component: () => <HomeDuel players={players} pair={pair} />
  })
  const vsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/{-$lang}/vs/",
    component: () => <div>Vs page</div>
  })
  const duelRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/{-$lang}/vs/$left/$right",
    component: () => <div>Sample duel page</div>
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([homeRoute, vsRoute, duelRoute]),
    history: createMemoryHistory({ initialEntries: ["/"] })
  })
  await router.load()

  render(<RouterProvider router={router} />)
}

describe("HomeDuel", () => {
  it("renders nothing when fewer than two players and no complete pair are available", async () => {
    await renderHomeDuel([ADA], [GRACE])
    expect(screen.queryByRole("heading", { name: "Duel" })).not.toBeInTheDocument()
  })

  it("renders the sample duel link with matching score and the Find a rival link", async () => {
    await renderHomeDuel([ADA, LINUS])

    const sampleLink = screen.getByRole("link", {
      name: "Sample duel: Ada Lovelace vs Linus Torvalds"
    })
    expect(sampleLink).toHaveAttribute("href", "/vs/ada/linus")
    expect(sampleLink).toHaveTextContent("3–3")

    expect(screen.getByRole("link", { name: "Find a rival" })).toHaveAttribute("href", "/vs")
  })

  it("prefers the explicit pair prop when both players are provided", async () => {
    await renderHomeDuel([ADA, LINUS], [GRACE, ALAN])

    const sampleLink = screen.getByRole("link", {
      name: "Sample duel: Grace Hopper vs Alan Turing"
    })
    expect(sampleLink).toHaveAttribute("href", "/vs/grace/alan")
    expect(sampleLink).toHaveTextContent("3–3")
  })
})
