import { beforeEach, describe, expect, it, vi } from "vitest"

import type { ListPlayer } from "@/types/player.types"

import { playerBadgeResponse } from "@/features/og/server/badge.server"
import { getBadgePlayer } from "@/api/players.functions"

vi.mock("@/api/players.functions", () => ({
  getBadgePlayer: vi.fn()
}))
vi.mock("@/api/home-top.functions", () => ({}))
vi.mock("@/api/player-list.functions", () => ({}))

const stat = (key: string, value: number) => ({ key, value })

const PLAYER = {
  login: "Octocat",
  name: "The Octocat",
  avatarUrl: "https://avatars.githubusercontent.com/u/583231?v=4",
  club: null,
  position: "Backend",
  ovr: 88,
  ovrExact: 88.4,
  rarity: "gold",
  title: { stat: "act", rarity: "gold", variant: 0 },
  stats: {
    act: stat("act", 88),
    imp: stat("imp", 85),
    com: stat("com", 82),
    rep: stat("rep", 84),
    con: stat("con", 86),
    exp: stat("exp", 80)
  },
  year: { commits: 200, prs: 20, reviews: 10, issues: 5, activeDays: 100, longestStreak: 14 },
  career: { followers: 100, stars: 500, contributions: 1000 },
  badges: [],
  fetchedAt: "2026-11-29T00:00:00Z"
} as unknown as ListPlayer

describe("playerBadgeResponse", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns 200 unranked SVG for invalid usernames without querying storage", async () => {
    const response = await playerBadgeResponse(
      "bad--name",
      new URL("https://gitscout.io/badge/bad--name.svg"),
      {}
    )

    expect(getBadgePlayer).not.toHaveBeenCalled()
    expect(response.status).toBe(200)
    expect(response.headers.get("Content-Type")).toBe("image/svg+xml; charset=utf-8")
    expect(await response.text()).toContain("no rating")
  })

  it("redirects non-canonical unknown logins and drops explicit lang=en", async () => {
    vi.mocked(getBadgePlayer).mockResolvedValue(null)

    const response = await playerBadgeResponse(
      "GhostUser",
      new URL("https://gitscout.io/badge/GhostUser.svg?lang=en&foo=bar"),
      { locale: "en" }
    )

    expect(response.status).toBe(308)
    expect(response.headers.get("Location")).toBe("/badge/ghostuser.svg")
  })

  it("redirects known players to stored login casing and keeps non-English lang", async () => {
    vi.mocked(getBadgePlayer).mockResolvedValue({ player: PLAYER, rank: 1 })

    const response = await playerBadgeResponse(
      "octocat",
      new URL("https://gitscout.io/badge/octocat.svg?lang=tr"),
      { locale: "tr" }
    )

    expect(response.status).toBe(308)
    expect(response.headers.get("Location")).toBe("/badge/Octocat.svg?lang=tr")
  })

  it("returns 200 SVG with player rating and cache headers when URL is canonical", async () => {
    vi.mocked(getBadgePlayer).mockResolvedValue({ player: PLAYER, rank: 1 })

    const response = await playerBadgeResponse(
      "Octocat",
      new URL("https://gitscout.io/badge/Octocat.svg?lang=tr"),
      { locale: "tr" }
    )

    expect(response.status).toBe(200)
    expect(response.headers.get("Content-Type")).toBe("image/svg+xml; charset=utf-8")
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=3600")
    expect(response.headers.get("Vercel-CDN-Cache-Control")).toBe(
      "max-age=604800, stale-while-revalidate=86400"
    )
    expect(response.headers.get("Vercel-Cache-Tag")).toBe("player-octocat")
    const svg = await response.text()
    expect(svg).toContain("88")
  })
  it("serves the code badge at its canonical address without a redirect", async () => {
    vi.mocked(getBadgePlayer).mockResolvedValue({ player: PLAYER, rank: 1 })

    for (const [search, options] of [
      ["?type=code", { type: "code" }],
      ["?type=code&size=full", { type: "code", size: "full" }],
      ["?type=code&lang=tr", { type: "code", locale: "tr" }]
    ] as const) {
      const response = await playerBadgeResponse(
        "Octocat",
        new URL(`https://gitscout.io/badge/Octocat.svg${search}`),
        options
      )
      expect(response.status).toBe(200)
      const svg = await response.text()
      expect(svg).toContain("The Octocat")
      expect(svg).toContain(">88<")
    }
  })

  it("drops default and card-only parameters from the address", async () => {
    vi.mocked(getBadgePlayer).mockResolvedValue({ player: PLAYER, rank: 1 })

    const medium = await playerBadgeResponse(
      "Octocat",
      new URL("https://gitscout.io/badge/Octocat.svg?size=medium&type=code"),
      { type: "code", size: "medium" }
    )
    expect(medium.headers.get("Location")).toBe("/badge/Octocat.svg?type=code")

    const card = await playerBadgeResponse(
      "Octocat",
      new URL("https://gitscout.io/badge/Octocat.svg?type=card&size=full"),
      { type: "card", size: "full" }
    )
    expect(card.headers.get("Location")).toBe("/badge/Octocat.svg")
  })

  it("returns the unranked code badge for an unknown login", async () => {
    vi.mocked(getBadgePlayer).mockResolvedValue(null)

    const response = await playerBadgeResponse(
      "ghostuser",
      new URL("https://gitscout.io/badge/ghostuser.svg?type=code"),
      { type: "code" }
    )

    expect(response.status).toBe(200)
    const svg = await response.text()
    expect(svg).toContain("null")
    expect(svg).toContain("no rating")
  })
})
