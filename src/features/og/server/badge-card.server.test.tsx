import { http, HttpResponse } from "msw"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { ListPlayer } from "@/types/player.types"
import { BADGE_CARD_SIZES } from "@/constants/badge.constants"

import { renderOgPng } from "@/lib/og-image"

import { playerBadgeCardResponse } from "@/features/og/server/badge-card.server"
import { getBadgePlayer } from "@/api/players.functions"
import { server } from "@/test/server"

vi.mock("@/api/players.functions", () => ({
  getBadgePlayer: vi.fn()
}))
vi.mock("@/api/home-top.functions", () => ({}))
vi.mock("@/api/player-list.functions", () => ({}))

vi.mock("@/lib/og-image", () => ({
  OG_FONT_FAMILY: "JetBrains Mono",
  OG_SIZE: { width: 1200, height: 630 },
  renderOgPng: vi.fn()
}))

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

describe("playerBadgeCardResponse", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(renderOgPng).mockResolvedValue(new Uint8Array([137, 80, 78, 71]))
  })

  it("renders a 200 unranked PNG for invalid usernames", async () => {
    const response = await playerBadgeCardResponse(
      "bad--name",
      new URL("https://gitscout.io/badge/bad--name.png"),
      { size: undefined, locale: undefined }
    )

    expect(getBadgePlayer).not.toHaveBeenCalled()
    expect(response.status).toBe(200)
    expect(response.headers.get("Content-Type")).toBe("image/png")
    expect(response.headers.get("Content-Length")).toBe("4")
    expect(renderOgPng).toHaveBeenCalledWith(expect.anything(), {
      ...BADGE_CARD_SIZES.medium,
      scale: 2
    })
  })

  it("redirects to canonical path with stored login casing and canonical query params", async () => {
    vi.mocked(getBadgePlayer).mockResolvedValue({ player: PLAYER, rank: 1 })

    const response = await playerBadgeCardResponse(
      "octocat",
      new URL("https://gitscout.io/badge/octocat.png?lang=en&size=full&junk=1"),
      { size: "full", locale: "en" }
    )

    expect(response.status).toBe(308)
    expect(response.headers.get("Location")).toBe("/badge/Octocat.png?size=full")
  })

  it("loads avatar and renders full-size card PNG when URL is canonical", async () => {
    let requestedSize: string | null = null
    server.use(
      http.get("https://avatars.githubusercontent.com/*", ({ request }) => {
        requestedSize = new URL(request.url).searchParams.get("s")
        return new HttpResponse(new Uint8Array([1, 2, 3]), {
          status: 200,
          headers: { "Content-Type": "image/png" }
        })
      })
    )
    vi.mocked(getBadgePlayer).mockResolvedValue({ player: PLAYER, rank: 1 })

    const response = await playerBadgeCardResponse(
      "Octocat",
      new URL("https://gitscout.io/badge/Octocat.png?size=full&lang=tr"),
      { size: "full", locale: "tr" }
    )

    expect(requestedSize).toBe("280")
    expect(response.status).toBe(200)
    expect(response.headers.get("Content-Type")).toBe("image/png")
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=3600")
    expect(response.headers.get("Vercel-CDN-Cache-Control")).toBe(
      "max-age=604800, stale-while-revalidate=86400"
    )
    expect(response.headers.get("Vercel-Cache-Tag")).toBe("player-octocat")
    expect(renderOgPng).toHaveBeenCalledWith(expect.anything(), {
      ...BADGE_CARD_SIZES.full,
      scale: 2
    })
  })

  it("keeps a card drawn without its avatar only briefly", async () => {
    server.use(
      http.get(
        "https://avatars.githubusercontent.com/*",
        () => new HttpResponse(null, { status: 404 })
      )
    )
    vi.mocked(getBadgePlayer).mockResolvedValue({ player: PLAYER, rank: 1 })

    const response = await playerBadgeCardResponse(
      "Octocat",
      new URL("https://gitscout.io/badge/Octocat.png"),
      { size: undefined, locale: undefined }
    )

    expect(response.status).toBe(200)
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=60, s-maxage=300")
  })
})
