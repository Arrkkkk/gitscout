import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { SCORE_VERSION } from "@/constants/scoring.constants"

const store = vi.hoisted(() => new Map<string, unknown>())
const env = vi.hoisted(() => ({ usesSampleData: false }))

vi.mock("@/env.server", () => ({
  get usesSampleData() {
    return env.usesSampleData
  }
}))

const db = vi.hoisted(() => ({
  getListPlayers: vi.fn(),
  getLatestAdditions: vi.fn(),
  getRecentLogins: vi.fn(),
  countPlayers: vi.fn(),
  countRecentPlayers: vi.fn(),
  getRecentProfileViews: vi.fn(),
  getWeeklyTrends: vi.fn(),
  getRankBaseline: vi.fn(),
  getRankBaselineTakenAt: vi.fn(),
  mergeListPlayers: vi.fn()
}))

vi.mock("@vercel/functions", () => ({
  getCache: () => ({
    get: (key: string) => Promise.resolve(store.get(key)),
    set: (key: string, value: unknown) => {
      store.set(key, value)
      return Promise.resolve()
    }
  })
}))

vi.mock("@/server/player-store.server", () => db)
vi.mock("@/server/player-activity-store.server", () => db)

/** A fresh module: what a new deployment or a cold server starts with. */
async function freshListCache() {
  vi.resetModules()
  return import("@/server/list-cache.server")
}

describe("cachedList", () => {
  beforeEach(() => {
    store.clear()
    env.usesSampleData = false
    vi.clearAllMocks()
    vi.spyOn(console, "error").mockImplementation(() => {})
    db.getListPlayers.mockResolvedValue({ players: [], changedAt: {} })
    db.getLatestAdditions.mockResolvedValue([])
    db.getRecentLogins.mockResolvedValue([])
    db.countRecentPlayers.mockResolvedValue(0)
    db.countPlayers.mockResolvedValue(0)
    db.getRecentProfileViews.mockResolvedValue({})
  })

  afterEach(() => {
    vi.doUnmock("@/constants/scoring.constants")
  })

  it("starts a new server from the shared copy", async () => {
    await (await freshListCache()).cachedList()
    await (await freshListCache()).cachedList()
    expect(db.getListPlayers).toHaveBeenCalledTimes(1)
    expect([...store.keys()]).toEqual([`list:${SCORE_VERSION}.3`])
  })

  it("leaves views out of the list and reads them on their own", async () => {
    db.getRecentProfileViews.mockResolvedValue({ ada: 3 })
    const cache = await freshListCache()
    await cache.cachedList()
    expect(db.getRecentProfileViews).not.toHaveBeenCalled()
    await expect(cache.cachedViews()).resolves.toEqual({
      profileViews: { ada: 3 },
      columnViews: { ada: 3 }
    })
    expect(db.getRecentProfileViews).toHaveBeenCalledTimes(2)
  })

  it("reads everything again once a player was deleted", async () => {
    vi.useFakeTimers({ toFake: ["Date"] })
    try {
      const ada = { login: "Ada" }
      db.getListPlayers.mockResolvedValue({ players: [ada, { login: "Bob" }], changedAt: {} })
      db.mergeListPlayers.mockImplementation((players: unknown[]) => players)
      db.countPlayers.mockResolvedValue(1)
      const cache = await freshListCache()
      await cache.cachedList()
      db.getListPlayers.mockResolvedValue({ players: [ada], changedAt: {} })
      vi.setSystemTime(Date.now() + 6 * 60_000)

      await expect(cache.cachedList()).resolves.toMatchObject({ players: [ada] })
      expect(db.getListPlayers).toHaveBeenLastCalledWith()
    } finally {
      vi.useRealTimers()
    }
  })

  it("reads last week's ranks again only after a new snapshot", async () => {
    vi.useFakeTimers({ toFake: ["Date"] })
    try {
      db.getRankBaselineTakenAt.mockResolvedValue("2026-12-01T00:00:00.000Z")
      db.getRankBaseline.mockResolvedValue({ ada: 1 })
      const cache = await freshListCache()
      await cache.cachedRankBaseline()
      vi.setSystemTime(Date.now() + 61 * 60_000)
      await expect(cache.cachedRankBaseline()).resolves.toEqual({ ada: 1 })
      expect(db.getRankBaseline).toHaveBeenCalledTimes(1)

      db.getRankBaselineTakenAt.mockResolvedValue("2026-12-08T00:00:00.000Z")
      db.getRankBaseline.mockResolvedValue({ ada: 2 })
      vi.setSystemTime(Date.now() + 61 * 60_000)
      await expect(cache.cachedRankBaseline()).resolves.toEqual({ ada: 2 })
      expect(db.getRankBaselineTakenAt).toHaveBeenCalledTimes(3)
    } finally {
      vi.useRealTimers()
    }
  })

  it("reads everything again when the shared copy is unreadable", async () => {
    store.set(`list:${SCORE_VERSION}.3`, "not a stored list")
    await expect((await freshListCache()).cachedList()).resolves.toMatchObject({ players: [] })
    expect(db.getListPlayers).toHaveBeenCalledTimes(1)
  })

  it("ignores a copy stored under another score version", async () => {
    await (await freshListCache()).cachedList()
    vi.doMock("@/constants/scoring.constants", async (importOriginal) => ({
      ...(await importOriginal<object>()),
      SCORE_VERSION: SCORE_VERSION + 1
    }))
    await (await freshListCache()).cachedList()
    expect(db.getListPlayers).toHaveBeenCalledTimes(2)
    expect(store.has(`list:${SCORE_VERSION + 1}.3`)).toBe(true)
  })

  it("keeps sample lists out of the shared copy", async () => {
    env.usesSampleData = true
    store.set(`list:${SCORE_VERSION}.3`, "a copy a real deployment stored")
    const cache = await freshListCache()
    await cache.cachedList()
    await cache.cachedList()
    expect(db.getListPlayers).toHaveBeenCalledTimes(1)
    expect(store.get(`list:${SCORE_VERSION}.3`)).toBe("a copy a real deployment stored")
    expect(store.size).toBe(1)
  })
})
