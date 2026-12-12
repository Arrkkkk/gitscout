import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { FrozenSeason } from "@/types/season.types"

import { getFrozenSeason, getSeasonFacts } from "@/server/season-store.server"

vi.mock("@/server/season-store.server", () => ({
  getFrozenSeason: vi.fn(),
  getSeasonFacts: vi.fn()
}))
vi.mock("@/env.server", () => ({ serverEnv: {}, usesSampleData: false }))

const MINUTE = 60_000
const facts = { calendar: [{ date: "2026-01-01", count: 3 }], yearly: [], yearRepos: [] }
const row = { login: "Ada", year: 2026 } as FrozenSeason

describe("season cache", () => {
  beforeEach(() => {
    vi.resetModules()
    vi.clearAllMocks()
    // Before the import: the caches read the clock they were created with.
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date("2026-12-04T12:00:00Z"))
    vi.mocked(getSeasonFacts).mockResolvedValue(facts)
    vi.mocked(getFrozenSeason).mockResolvedValue(row)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const load = () => import("@/server/season-cache.server")

  it("reads a calendar once per login and fetchedAt", async () => {
    const { cachedSeasonFacts } = await load()

    expect(await cachedSeasonFacts("ada", "t1")).toBe(facts)
    expect(await cachedSeasonFacts("ada", "t1")).toBe(facts)
    expect(getSeasonFacts).toHaveBeenCalledTimes(1)
  })

  it("reads again once the card is refreshed", async () => {
    const { cachedSeasonFacts } = await load()

    await cachedSeasonFacts("ada", "t1")
    await cachedSeasonFacts("ada", "t2")
    expect(getSeasonFacts).toHaveBeenCalledTimes(2)
  })

  it("ignores the login's case", async () => {
    const { cachedSeasonFacts } = await load()

    await cachedSeasonFacts("Ada", "t1")
    await cachedSeasonFacts("ADA", "t1")
    expect(getSeasonFacts).toHaveBeenCalledTimes(1)
  })

  it("does not keep a missing calendar", async () => {
    vi.mocked(getSeasonFacts).mockResolvedValue(null)
    const { cachedSeasonFacts } = await load()

    expect(await cachedSeasonFacts("ada", "t1")).toBeNull()
    expect(await cachedSeasonFacts("ada", "t1")).toBeNull()
    expect(getSeasonFacts).toHaveBeenCalledTimes(2)
  })

  it("shares one read between views arriving together", async () => {
    const { cachedSeasonFacts } = await load()

    await Promise.all([cachedSeasonFacts("ada", "t1"), cachedSeasonFacts("ada", "t1")])
    expect(getSeasonFacts).toHaveBeenCalledTimes(1)
  })

  it("does not keep a failed read and passes the error on", async () => {
    vi.mocked(getSeasonFacts).mockRejectedValueOnce(new Error("db down"))
    const { cachedSeasonFacts } = await load()

    await expect(cachedSeasonFacts("ada", "t1")).rejects.toThrow("db down")
    expect(await cachedSeasonFacts("ada", "t1")).toBe(facts)
    expect(getSeasonFacts).toHaveBeenCalledTimes(2)
  })

  it("asks again about a season that is not frozen yet", async () => {
    vi.mocked(getFrozenSeason).mockResolvedValueOnce(null)
    const { cachedFrozenSeason } = await load()

    expect(await cachedFrozenSeason("ada", 2026)).toBeNull()
    expect(await cachedFrozenSeason("ada", 2026)).toBe(row)
    expect(getFrozenSeason).toHaveBeenCalledTimes(2)
  })

  it("keeps a frozen season for an hour", async () => {
    const { cachedFrozenSeason } = await load()

    await cachedFrozenSeason("ada", 2026)
    vi.setSystemTime(Date.now() + 59 * MINUTE)
    await cachedFrozenSeason("ADA", 2026)
    expect(getFrozenSeason).toHaveBeenCalledTimes(1)

    vi.setSystemTime(Date.now() + 2 * MINUTE)
    await cachedFrozenSeason("ada", 2026)
    expect(getFrozenSeason).toHaveBeenCalledTimes(2)
  })
})
