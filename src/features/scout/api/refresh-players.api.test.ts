import { beforeEach, describe, expect, it, vi } from "vitest"

import { fetchPlayerFacts } from "@/features/scout/api/fetch-player-facts.api"
import { fetchRateLimit, GithubError } from "@/features/scout/api/get-github-data.api"
import type * as GithubApi from "@/features/scout/api/get-github-data.api"
import {
  getStaleLogins,
  postponePlayer,
  replacePlayerFacts
} from "@/features/scout/api/player-write-store"
import { refreshStalePlayers } from "@/features/scout/api/refresh-players.api"
import { REFRESH } from "@/features/scout/constants/scoring.constants"
import type { PlayerFacts } from "@/features/scout/types/player.types"

vi.mock("@/features/scout/api/fetch-player-facts.api", () => ({ fetchPlayerFacts: vi.fn() }))
vi.mock("@/features/scout/api/get-github-data.api", async (importOriginal) => ({
  ...(await importOriginal<typeof GithubApi>()),
  fetchRateLimit: vi.fn()
}))
vi.mock("@/features/scout/api/player-write-store", () => ({
  getStaleLogins: vi.fn(),
  postponePlayer: vi.fn(),
  replacePlayerFacts: vi.fn()
}))

const facts = (login: string) => ({ login }) as PlayerFacts

/** A fake clock that advances as if each card takes `cardMs`. */
function fakeClock(cardMs: number) {
  let now = 0
  vi.mocked(fetchPlayerFacts).mockImplementation(async (login) => {
    now += cardMs
    return facts(login)
  })
  return () => now
}

describe("refreshStalePlayers", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.mocked(fetchRateLimit).mockResolvedValue({ core: 5000, graphql: 5000 })
  })

  it("haftalık kayıttan önce verilen andan önce yenilenmiş kartları sıraya alır", async () => {
    vi.mocked(getStaleLogins).mockResolvedValue([])
    const before = new Date("2026-12-13T22:00:00Z")

    await refreshStalePlayers(fakeClock(1_000), REFRESH.timeBudgetMs, 1, before)

    expect(getStaleLogins).toHaveBeenCalledWith(REFRESH.maxPerRun, before, before)
  })

  it("onaylı kartları bir gün, diğerlerini bir hafta sonra eskimiş sayar", async () => {
    vi.mocked(getStaleLogins).mockResolvedValue([])
    const now = Date.parse("2026-12-06T12:00:00Z")
    const day = 24 * 60 * 60_000

    await refreshStalePlayers(() => now)

    expect(getStaleLogins).toHaveBeenCalledWith(
      REFRESH.maxPerRun,
      new Date(now - REFRESH.maxAgeDays * day),
      new Date(now - REFRESH.verifiedMaxAgeHours * 60 * 60_000)
    )
  })

  it("süre yettiği sürece bütün eskimiş kartları yeniler", async () => {
    vi.mocked(getStaleLogins).mockResolvedValue(["a", "b", "c", "d", "e"])
    const clock = fakeClock(1_000)

    const result = await refreshStalePlayers(clock)

    expect(getStaleLogins).toHaveBeenCalledWith(
      REFRESH.maxPerRun,
      expect.any(Date),
      expect.any(Date)
    )
    expect(result.refreshed).toEqual(["a", "b", "c", "d", "e"])
    expect(result.skipped).toEqual([])
    expect(replacePlayerFacts).toHaveBeenCalledTimes(5)
  })

  it("süre dolunca durur, kalanları sonraki çalışmaya bırakır", async () => {
    vi.mocked(getStaleLogins).mockResolvedValue(["a", "b", "c", "d"])
    const clock = fakeClock(REFRESH.timeBudgetMs / 2)

    const result = await refreshStalePlayers(clock, REFRESH.timeBudgetMs, 1)

    expect(result.refreshed).toEqual(["a", "b"])
    expect(result.skipped).toEqual(["c", "d"])
    expect(fetchPlayerFacts).toHaveBeenCalledTimes(2)
  })

  it("bulunamayan hesabı erteler, diğer hatalarda sıradakine geçer", async () => {
    vi.mocked(getStaleLogins).mockResolvedValue(["gone", "broken", "ok"])
    vi.mocked(fetchPlayerFacts).mockImplementation(async (login) => {
      if (login === "gone") throw new GithubError("yok", "not-found")
      if (login === "broken") throw new GithubError("502", "request")
      return facts(login)
    })

    const result = await refreshStalePlayers(() => 0)

    expect(postponePlayer).toHaveBeenCalledWith("gone")
    expect(result).toEqual({
      refreshed: ["ok"],
      postponed: ["gone"],
      failed: ["broken"],
      skipped: [],
      reserved: false
    })
  })

  it("GitHub kotası bitince çalışmayı bitirir", async () => {
    vi.mocked(getStaleLogins).mockResolvedValue(["a", "b", "c"])
    vi.mocked(fetchPlayerFacts).mockImplementation(async (login) => {
      if (login === "b") throw new GithubError("limit", "rate-limit")
      return facts(login)
    })

    const result = await refreshStalePlayers(() => 0, REFRESH.timeBudgetMs, 1)

    expect(result).toEqual({
      refreshed: ["a"],
      postponed: [],
      failed: ["b"],
      skipped: ["c"],
      reserved: false
    })
    expect(fetchPlayerFacts).toHaveBeenCalledTimes(2)
  })

  it("stops before the visitors' share of the GitHub limit is touched", async () => {
    vi.mocked(getStaleLogins).mockResolvedValue(["a", "b", "c"])
    vi.mocked(fetchPlayerFacts).mockImplementation(async (login) => facts(login))
    vi.mocked(fetchRateLimit)
      .mockResolvedValueOnce({ core: 1600, graphql: 4000 })
      .mockResolvedValueOnce({ core: REFRESH.reserve.core, graphql: 4000 })

    const result = await refreshStalePlayers(() => 0)

    expect(result).toEqual({
      refreshed: ["a"],
      postponed: [],
      failed: [],
      skipped: ["b", "c"],
      reserved: true
    })
  })

  it("also keeps the GraphQL reserve", async () => {
    vi.mocked(getStaleLogins).mockResolvedValue(["a"])
    vi.mocked(fetchRateLimit).mockResolvedValue({ core: 4000, graphql: 1000 })

    const result = await refreshStalePlayers(() => 0)

    expect(result.reserved).toBe(true)
    expect(fetchPlayerFacts).not.toHaveBeenCalled()
  })

  it("refreshes several cards at once and still covers the whole queue", async () => {
    vi.mocked(getStaleLogins).mockResolvedValue(["a", "b", "c", "d", "e"])
    let running = 0
    let peak = 0
    vi.mocked(fetchPlayerFacts).mockImplementation(async (login) => {
      running += 1
      peak = Math.max(peak, running)
      await new Promise((resolve) => setTimeout(resolve, 5))
      running -= 1
      return facts(login)
    })

    const result = await refreshStalePlayers(() => 0, REFRESH.timeBudgetMs, 3)

    expect(peak).toBe(3)
    expect([...result.refreshed].sort()).toEqual(["a", "b", "c", "d", "e"])
    expect(replacePlayerFacts).toHaveBeenCalledTimes(5)
  })
})
