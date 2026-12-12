import { notFound } from "@tanstack/react-router"
import { http, HttpResponse } from "msw"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { ListPlayer, ScoredPlayer, Top } from "@/types/player.types"
import type { SeasonReport } from "@/types/season.types"

import { renderOgPng } from "@/lib/og-image"
import { dayStamp, ogVersion, weekStamp } from "@/helpers/card/og-version"
import { toListPlayer } from "@/helpers/list-player"

import {
  duelOgResponse,
  leagueOgResponse,
  loadAvatar,
  openDuelOgResponse,
  playerOgResponse,
  recapOgResponse,
  topOgResponse
} from "@/features/og/server/og-image.server"
import { findTop } from "@/api/home-top.functions"
import { findLeague } from "@/api/league.functions"
import { findListPlayers } from "@/api/player-list.functions"
import { loadSeasonReport } from "@/api/players.functions"
import { getScoredPlayer } from "@/server/player-store.server"
import { server } from "@/test/server"

vi.mock("@/server/player-store.server", () => ({
  getScoredPlayer: vi.fn()
}))

vi.mock("@/api/league.functions", () => ({
  findLeague: vi.fn()
}))

vi.mock("@/api/home-top.functions", () => ({
  findTop: vi.fn()
}))
const listState = vi.hoisted(() => ({ at: 0 }))
vi.mock("@/server/list-cache.server", () => ({
  cachedList: vi.fn(async () => ({ at: listState.at }))
}))
vi.mock("@/api/player-list.functions", () => ({
  findListPlayers: vi.fn()
}))
vi.mock("@/api/players.functions", () => ({
  loadSeasonReport: vi.fn()
}))

// The story's slides need a whole season; the preview only takes the last one's facts.
vi.mock("@/helpers/season/season-story", () => ({
  seasonStorySlides: () => []
}))

const store = vi.hoisted(() => new Map<string, unknown>())

vi.mock("@vercel/functions", () => ({
  getCache: () => ({
    get: (key: string) => Promise.resolve(store.get(key)),
    set: (key: string, value: unknown) => {
      store.set(key, value)
      return Promise.resolve()
    }
  })
}))

vi.mock("@/lib/og-image", () => ({
  OG_FONT_FAMILY: "JetBrains Mono",
  OG_SIZE: { width: 1200, height: 630 },
  renderOgPng: vi.fn()
}))

const stat = (key: string, value: number) => ({
  key,
  value,
  raw: value,
  summary: { key },
  parts: []
})

function makeScoredPlayer(login: string, fetchedAt: string): ScoredPlayer {
  return {
    login,
    name: login,
    avatarUrl: "https://avatars.githubusercontent.com/u/1?v=4",
    club: null,
    position: "Backend",
    positionBreakdown: { repoCount: 1, pythonAsData: false, roles: [], languages: [] },
    topRepos: [],
    ovr: 85,
    ovrExact: 85,
    rarity: "gold",
    title: { stat: "act", rarity: "gold", variant: 0 },
    archetype: { rarity: "gold", strengths: ["act"], growth: [] },
    stats: {
      act: stat("act", 85),
      imp: stat("imp", 85),
      com: stat("com", 85),
      rep: stat("rep", 85),
      con: stat("con", 85),
      exp: stat("exp", 85)
    },
    year: { commits: 200, prs: 20, reviews: 10, issues: 5, activeDays: 100, longestStreak: 14 },
    career: { followers: 100, stars: 500, contributions: 1000 },
    badges: [],
    fetchedAt
  } as unknown as ScoredPlayer
}

describe("loadAvatar", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, "error").mockImplementation(() => {})
  })

  it("resizes the avatar query param and returns a base64 data URI", async () => {
    let seenSize: string | null = null
    server.use(
      http.get("https://avatars.githubusercontent.com/u/1", ({ request }) => {
        seenSize = new URL(request.url).searchParams.get("s")
        return new HttpResponse(new Uint8Array([65, 66]), {
          status: 200,
          headers: { "Content-Type": "image/webp" }
        })
      })
    )

    const result = await loadAvatar("https://avatars.githubusercontent.com/u/1?v=4", 160)

    expect(seenSize).toBe("160")
    expect(result).toBe("data:image/webp;base64,QUI=")
  })

  it("returns null on failed responses, oversized payloads, or invalid URLs", async () => {
    server.use(
      http.get(
        "https://avatars.githubusercontent.com/u/fail",
        () => new HttpResponse(null, { status: 404 })
      ),
      http.get(
        "https://avatars.githubusercontent.com/u/big-header",
        () =>
          new HttpResponse(new Uint8Array([1]), {
            status: 200,
            headers: { "Content-Length": String(2 * 1024 * 1024) }
          })
      ),
      http.get(
        "https://avatars.githubusercontent.com/u/big-body",
        () => new HttpResponse(new Uint8Array(1024 * 1024 + 1), { status: 200 })
      )
    )

    expect(await loadAvatar("https://avatars.githubusercontent.com/u/fail")).toBeNull()
    expect(await loadAvatar("https://avatars.githubusercontent.com/u/big-header")).toBeNull()
    expect(await loadAvatar("https://avatars.githubusercontent.com/u/big-body")).toBeNull()
    expect(await loadAvatar("not-a-valid-url")).toBeNull()
  })
})

describe("OG image responses", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(findListPlayers).mockResolvedValue(new Map())
    vi.mocked(renderOgPng).mockResolvedValue(new Uint8Array([1, 2, 3, 4]))
    server.use(
      http.get(
        "https://avatars.githubusercontent.com/*",
        () =>
          new HttpResponse(new Uint8Array([1, 2]), {
            status: 200,
            headers: { "Content-Type": "image/png" }
          })
      )
    )
  })

  it("handles 404, 308 canonical redirect, and 200 PNG in playerOgResponse", async () => {
    expect(
      (await playerOgResponse("bad--name", new URL("https://gitscout.io/og/bad--name"))).status
    ).toBe(404)

    vi.mocked(getScoredPlayer).mockResolvedValue(null)
    expect((await playerOgResponse("ghost", new URL("https://gitscout.io/og/ghost"))).status).toBe(
      404
    )

    const fetchedAt = "2026-11-29T00:00:00Z"
    const version = ogVersion(Date.parse(fetchedAt))
    vi.mocked(getScoredPlayer).mockResolvedValue(makeScoredPlayer("Octocat", fetchedAt))

    const redirect = await playerOgResponse(
      "octocat",
      new URL("https://gitscout.io/og/octocat?v=stale")
    )
    expect(redirect.status).toBe(308)
    expect(redirect.headers.get("Location")).toBe(`/og/Octocat?v=${version}`)

    const ok = await playerOgResponse(
      "Octocat",
      new URL(`https://gitscout.io/og/Octocat?v=${version}`)
    )
    expect(ok.status).toBe(200)
    expect(ok.headers.get("Content-Type")).toBe("image/png")
    expect(ok.headers.get("X-Image-Size")).toBe("1200x630")
  })

  it("handles 404, combined version redirect, and 200 PNG in duelOgResponse", async () => {
    vi.mocked(getScoredPlayer).mockResolvedValue(null)
    expect((await duelOgResponse("a", "b", new URL("https://gitscout.io/og/vs/a/b"))).status).toBe(
      404
    )

    const leftAt = "2026-11-20T00:00:00Z"
    const rightAt = "2026-11-29T00:00:00Z"
    const version = ogVersion(Date.parse(leftAt), Date.parse(rightAt))
    vi.mocked(getScoredPlayer)
      .mockResolvedValueOnce(makeScoredPlayer("Ada", leftAt))
      .mockResolvedValueOnce(makeScoredPlayer("Linus", rightAt))

    const redirect = await duelOgResponse(
      "ada",
      "linus",
      new URL("https://gitscout.io/og/vs/ada/linus")
    )
    expect(redirect.status).toBe(308)
    expect(redirect.headers.get("Location")).toBe(`/og/vs/Ada/Linus?v=${version}`)

    vi.mocked(getScoredPlayer)
      .mockResolvedValueOnce(makeScoredPlayer("Ada", leftAt))
      .mockResolvedValueOnce(makeScoredPlayer("Linus", rightAt))

    const ok = await duelOgResponse(
      "Ada",
      "Linus",
      new URL(`https://gitscout.io/og/vs/Ada/Linus?v=${version}`)
    )
    expect(ok.status).toBe(200)
    expect(ok.headers.get("X-Image-Size")).toBe("1200x630")
  })

  it("handles 404, version redirect, and 200 PNG in openDuelOgResponse", async () => {
    vi.mocked(getScoredPlayer).mockResolvedValue(null)
    expect((await openDuelOgResponse("a", new URL("https://gitscout.io/og/vs/a"))).status).toBe(404)

    const fetchedAt = "2026-11-29T00:00:00Z"
    const version = ogVersion(Date.parse(fetchedAt))
    vi.mocked(getScoredPlayer).mockResolvedValue(makeScoredPlayer("Ada", fetchedAt))

    const redirect = await openDuelOgResponse("ada", new URL("https://gitscout.io/tr/og/vs/ada"))
    expect(redirect.status).toBe(308)
    expect(redirect.headers.get("Location")).toBe(`/tr/og/vs/Ada?v=${version}`)

    const ok = await openDuelOgResponse(
      "Ada",
      new URL(`https://gitscout.io/og/vs/Ada?v=${version}`)
    )
    expect(ok.status).toBe(200)
    expect(ok.headers.get("X-Image-Size")).toBe("1200x630")
  })

  it("handles 404, slug/version redirect, and 200 PNG in topOgResponse", async () => {
    vi.mocked(findTop).mockResolvedValue(null)
    expect(
      (await topOgResponse("unknown", new URL("https://gitscout.io/og/top/unknown"))).status
    ).toBe(404)

    const version = ogVersion(weekStamp())
    vi.mocked(findTop).mockResolvedValue({
      country: "TR",
      slug: "turkey",
      unlocked: true,
      min: 25,
      total: 42,
      rarityCounts: { icon: 1, gold: 10, silver: 15, bronze: 16 },
      topPosition: "Frontend",
      players: [makeScoredPlayer("Octocat", "2026-11-29T00:00:00Z")]
    } as unknown as Top)

    const redirect = await topOgResponse("TURKEY", new URL("https://gitscout.io/og/top/TURKEY"))
    expect(redirect.status).toBe(308)
    expect(redirect.headers.get("Location")).toBe(`/og/top/turkey?v=${version}`)

    const ok = await topOgResponse(
      "turkey",
      new URL(`https://gitscout.io/og/top/turkey?v=${version}`)
    )
    expect(ok.status).toBe(200)
    expect(ok.headers.get("X-Image-Size")).toBe("1200x630")
  })

  it("handles 404, day version redirect, and 200 PNG in leagueOgResponse", async () => {
    vi.mocked(findLeague).mockResolvedValue(null)
    expect(
      (await leagueOgResponse("unknown", new URL("https://gitscout.io/og/league/unknown"))).status
    ).toBe(404)

    const version = ogVersion(dayStamp())
    vi.mocked(findLeague).mockResolvedValue({
      code: "abcdefghjk",
      name: "Friends",
      ownerLogin: "Octocat",
      successor: null,
      month: "2026-12-01",
      daysLeft: 28,
      full: false,
      members: [
        {
          login: "Octocat",
          player: makeScoredPlayer("Octocat", "2026-11-29T00:00:00Z"),
          points: 12,
          rank: 1
        }
      ],
      champions: [],
      pastChampions: []
    })

    const redirect = await leagueOgResponse(
      "abcdefghjk",
      new URL("https://gitscout.io/og/league/abcdefghjk?x=1")
    )
    expect(redirect.status).toBe(308)
    expect(redirect.headers.get("Location")).toBe(`/og/league/abcdefghjk?v=${version}`)

    const ok = await leagueOgResponse(
      "abcdefghjk",
      new URL(`https://gitscout.io/og/league/abcdefghjk?v=${version}`)
    )
    expect(ok.status).toBe(200)
    expect(ok.headers.get("X-Image-Size")).toBe("1200x630")
  })

  it("redirects a league image to its version without reading the league", async () => {
    const redirect = await leagueOgResponse(
      "abcdefghjk",
      new URL("https://gitscout.io/og/league/abcdefghjk?x=1")
    )

    expect(redirect.status).toBe(308)
    expect(findLeague).not.toHaveBeenCalled()
  })

  it("answers 404 for an unknown league only at the current version", async () => {
    vi.mocked(findLeague).mockResolvedValue(null)
    const version = ogVersion(dayStamp())

    const missing = await leagueOgResponse(
      "abcdefghjk",
      new URL(`https://gitscout.io/og/league/abcdefghjk?v=${version}`)
    )
    expect(missing.status).toBe(404)

    const stale = await leagueOgResponse(
      "abcdefghjk",
      new URL("https://gitscout.io/og/league/abcdefghjk?v=old")
    )
    expect(stale.status).toBe(308)
  })
})

describe("stored OG images", () => {
  const fetchedAt = "2026-11-29T00:00:00Z"
  const playerUrl = new URL(`https://gitscout.io/og/Octocat?v=${ogVersion(Date.parse(fetchedAt))}`)
  const topUrl = new URL(`https://gitscout.io/og/top/turkey?v=${ogVersion(weekStamp())}`)

  /** Avatars of `https://avatars.githubusercontent.com/u/<n>` with `n` up to `failing` return 404. */
  function serveAvatars(failing: number) {
    server.use(
      http.get("https://avatars.githubusercontent.com/u/:id", ({ params }) =>
        Number(params.id) <= failing
          ? new HttpResponse(null, { status: 404 })
          : new HttpResponse(new Uint8Array([1]), { headers: { "Content-Type": "image/png" } })
      )
    )
  }

  function topWith(count: number): Top {
    const players = Array.from({ length: count }, (_, index) => ({
      ...makeScoredPlayer(`dev${index + 1}`, fetchedAt),
      avatarUrl: `https://avatars.githubusercontent.com/u/${index + 1}`
    }))
    return { country: "TR", slug: "turkey", total: count, players } as unknown as Top
  }

  beforeEach(() => {
    vi.clearAllMocks()
    store.clear()
    vi.stubEnv("DEV", false)
    vi.mocked(renderOgPng).mockResolvedValue(new Uint8Array([1, 2, 3, 4]))
    vi.mocked(getScoredPlayer).mockResolvedValue(makeScoredPlayer("Octocat", fetchedAt))
    vi.mocked(findListPlayers).mockResolvedValue(new Map())
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("draws a player's preview once", async () => {
    serveAvatars(0)
    await playerOgResponse("Octocat", playerUrl)
    const second = await playerOgResponse("Octocat", playerUrl)
    expect(second.headers.get("X-Image-Cache")).toBe("HIT")
    expect(renderOgPng).toHaveBeenCalledTimes(1)
  })

  it("draws again after a failed avatar", async () => {
    serveAvatars(1)
    await playerOgResponse("Octocat", playerUrl)
    await playerOgResponse("Octocat", playerUrl)
    expect(renderOgPng).toHaveBeenCalledTimes(2)
  })

  it("keeps a top preview with a few missing faces, but not with many", async () => {
    vi.mocked(findTop).mockResolvedValue(topWith(20))
    serveAvatars(6)
    await topOgResponse("turkey", topUrl)
    expect(store.size).toBe(0)
    serveAvatars(5)
    await topOgResponse("turkey", topUrl)
    expect(store.size).toBe(1)
  })

  it("stores a one-sided duel preview once", async () => {
    serveAvatars(0)
    const url = new URL(`https://gitscout.io/og/vs/Octocat?v=${ogVersion(Date.parse(fetchedAt))}`)
    await openDuelOgResponse("Octocat", url)
    const second = await openDuelOgResponse("Octocat", url)
    expect(second.headers.get("X-Image-Cache")).toBe("HIT")
    expect(renderOgPng).toHaveBeenCalledTimes(1)
  })

  it("does not store duels", async () => {
    serveAvatars(0)
    const url = new URL(
      `https://gitscout.io/og/vs/Octocat/Octocat?v=${ogVersion(Date.parse(fetchedAt))}`
    )
    expect((await duelOgResponse("Octocat", "Octocat", url)).status).toBe(200)
    expect(store.size).toBe(0)
  })
})

describe("previews drawn from the cached list", () => {
  const listedAt = "2026-11-29T00:00:00Z"
  const newerAt = "2026-11-30T00:00:00Z"
  const LONG = "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400"
  const SHORT = "public, max-age=60, s-maxage=300"

  const card = (login: string, fetchedAt = listedAt): ListPlayer =>
    toListPlayer(makeScoredPlayer(login, fetchedAt))

  function listWith(...cards: ListPlayer[]) {
    vi.mocked(findListPlayers).mockResolvedValue(
      new Map(cards.map((entry) => [entry.login.toLowerCase(), entry]))
    )
  }

  function serveAvatars(ok: boolean) {
    server.use(
      http.get("https://avatars.githubusercontent.com/*", () =>
        ok
          ? new HttpResponse(new Uint8Array([1]), { headers: { "Content-Type": "image/png" } })
          : new HttpResponse(null, { status: 404 })
      )
    )
  }

  const playerUrl = (v: string) => new URL(`https://gitscout.io/og/Octocat?v=${v}`)

  beforeEach(() => {
    vi.clearAllMocks()
    store.clear()
    vi.stubEnv("DEV", false)
    vi.mocked(renderOgPng).mockResolvedValue(new Uint8Array([1, 2, 3, 4]))
    vi.mocked(getScoredPlayer).mockResolvedValue(null)
    serveAvatars(true)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("draws a listed player without reading the database", async () => {
    listWith(card("Octocat"))
    const response = await playerOgResponse("octocat", playerUrl(ogVersion(Date.parse(listedAt))))
    expect(response.status).toBe(200)
    expect(response.headers.get("Cache-Control")).toBe(LONG)
    expect(getScoredPlayer).not.toHaveBeenCalled()
  })

  it("redirects an old or made-up version from the list alone", async () => {
    listWith(card("Octocat"))
    const location = `/og/Octocat?v=${ogVersion(Date.parse(listedAt))}`
    for (const v of ["random", ogVersion(Date.parse("2026-11-01T00:00:00Z"))]) {
      const response = await playerOgResponse("octocat", playerUrl(v))
      expect(response.status).toBe(308)
      expect(response.headers.get("Location")).toBe(location)
    }
    expect(getScoredPlayer).not.toHaveBeenCalled()
  })

  it("reads the card when the page names a newer one than the list", async () => {
    listWith(card("Octocat"))
    vi.mocked(getScoredPlayer).mockResolvedValue(makeScoredPlayer("Octocat", newerAt))
    const response = await playerOgResponse("Octocat", playerUrl(ogVersion(Date.parse(newerAt))))
    expect(response.status).toBe(200)
    expect(getScoredPlayer).toHaveBeenCalledTimes(1)
  })

  it("trusts the list for a version older than its last look", async () => {
    listWith(card("Octocat"))
    listState.at = Date.parse(newerAt) + 10 * 60_000
    try {
      await playerOgResponse("Octocat", playerUrl(ogVersion(Date.parse(newerAt))))
      expect(getScoredPlayer).not.toHaveBeenCalled()
    } finally {
      listState.at = 0
    }
  })

  it("reads a card live once a minute however the version is varied", async () => {
    listWith(card("Ocat"))
    vi.mocked(getScoredPlayer).mockResolvedValue(makeScoredPlayer("Ocat", newerAt))
    await playerOgResponse("Ocat", playerUrl(ogVersion(Date.parse(newerAt))))
    await playerOgResponse("Ocat", playerUrl(ogVersion(Date.parse(newerAt) + 1)))
    expect(getScoredPlayer).toHaveBeenCalledTimes(1)
  })

  it("reads an unlisted player once and answers 404 when there is none", async () => {
    listWith()
    const response = await playerOgResponse("ghost", new URL("https://gitscout.io/og/ghost"))
    expect(response.status).toBe(404)
    expect(getScoredPlayer).toHaveBeenCalledTimes(1)
    expect(getScoredPlayer).toHaveBeenCalledWith("ghost")
  })

  it("reads only the duel side missing from the list", async () => {
    listWith(card("Ada"))
    vi.mocked(getScoredPlayer).mockResolvedValue(makeScoredPlayer("Linus", listedAt))
    const v = ogVersion(Date.parse(listedAt))
    const response = await duelOgResponse(
      "Ada",
      "Linus",
      new URL(`https://gitscout.io/og/vs/Ada/Linus?v=${v}`)
    )
    expect(response.status).toBe(200)
    expect(getScoredPlayer).toHaveBeenCalledTimes(1)
    expect(getScoredPlayer).toHaveBeenCalledWith("Linus")
  })

  it("rereads a listed duel side when the page names a newer card than both", async () => {
    listWith(card("Ada"))
    vi.mocked(getScoredPlayer).mockImplementation((login) =>
      Promise.resolve(
        makeScoredPlayer(login === "Ada" ? "Ada" : "Linus", login === "Ada" ? newerAt : listedAt)
      )
    )
    const v = ogVersion(Date.parse(newerAt))
    const response = await duelOgResponse(
      "Ada",
      "Linus",
      new URL(`https://gitscout.io/og/vs/Ada/Linus?v=${v}`)
    )
    expect(response.status).toBe(200)
    expect(vi.mocked(getScoredPlayer).mock.calls).toEqual([["Linus"], ["Ada"]])
  })

  it("keeps a preview with a failed avatar only briefly", async () => {
    listWith(card("Octocat"), card("Ada"))
    const v = ogVersion(Date.parse(listedAt))
    const duelUrl = new URL(`https://gitscout.io/og/vs/Octocat/Ada?v=${v}`)

    serveAvatars(false)
    expect((await playerOgResponse("Octocat", playerUrl(v))).headers.get("Cache-Control")).toBe(
      SHORT
    )
    expect((await duelOgResponse("Octocat", "Ada", duelUrl)).headers.get("Cache-Control")).toBe(
      SHORT
    )

    serveAvatars(true)
    expect((await playerOgResponse("Octocat", playerUrl(v))).headers.get("Cache-Control")).toBe(
      LONG
    )
    expect((await duelOgResponse("Octocat", "Ada", duelUrl)).headers.get("Cache-Control")).toBe(
      LONG
    )
  })

  describe("recap", () => {
    const recapUrl = new URL(
      `https://gitscout.io/og/recap/Octocat?v=${ogVersion(Date.parse(listedAt))}`
    )

    const report = (fetchedAt: string) =>
      ({
        player: makeScoredPlayer("Octocat", fetchedAt),
        card: card("Octocat", fetchedAt),
        season: { year: 2026 }
      }) as unknown as SeasonReport

    it("serves a stored recap without reading the season", async () => {
      listWith(card("Octocat"))
      vi.mocked(loadSeasonReport).mockResolvedValue(report(listedAt))
      expect((await recapOgResponse("Octocat", recapUrl)).headers.get("Cache-Control")).toBe(LONG)
      const second = await recapOgResponse("Octocat", recapUrl)
      expect(second.headers.get("X-Image-Cache")).toBe("HIT")
      expect(loadSeasonReport).toHaveBeenCalledTimes(1)
      expect(getScoredPlayer).not.toHaveBeenCalled()
    })

    it("does not keep a recap drawn from another refresh than its key", async () => {
      listWith(card("Octocat"))
      vi.mocked(loadSeasonReport).mockResolvedValue(report(newerAt))
      const response = await recapOgResponse("Octocat", recapUrl)
      expect(response.status).toBe(200)
      expect(response.headers.get("Cache-Control")).toBe(SHORT)
      expect(store.size).toBe(0)
    })

    it("answers 404 for a player without a season", async () => {
      listWith(card("Octocat"))
      vi.mocked(loadSeasonReport).mockRejectedValue(notFound())
      expect((await recapOgResponse("Octocat", recapUrl)).status).toBe(404)
    })
  })
})
