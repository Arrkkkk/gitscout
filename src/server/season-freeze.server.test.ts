import { beforeEach, describe, expect, it, vi } from "vitest"

import type { ScoredPlayer } from "@/types/player.types"
import type { FrozenSeason } from "@/types/season.types"

import { pendingCatchUp } from "@/server/catch-up.server"
import {
  fetchSeasonCalendar,
  fetchSeasonCalendars,
  GithubError
} from "@/server/get-github-data.server"
import { createViewFreezer, freezeClosedSeasons, freezeSeason } from "@/server/season-freeze.server"
import {
  getFreezeInputs,
  getUnfrozenLogins,
  insertFrozenSeason
} from "@/server/season-store.server"

vi.mock("@/server/get-github-data.server", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fetchSeasonCalendar: vi.fn(),
  fetchSeasonCalendars: vi.fn()
}))
vi.mock("@/server/catch-up.server", () => ({ pendingCatchUp: vi.fn(async () => 0) }))
vi.mock("@/server/season-store.server", () => ({
  getFreezeInputs: vi.fn(),
  getUnfrozenLogins: vi.fn(),
  insertFrozenSeason: vi.fn()
}))

const CLOSED = new Date("2027-01-05T00:00:00Z")

function fullYear(year: number) {
  const start = Date.UTC(year, 0, 1)
  const length = (Date.UTC(year + 1, 0, 1) - start) / 86_400_000
  return Array.from({ length }, (_, index) => ({
    date: new Date(start + index * 86_400_000).toISOString().slice(0, 10),
    count: 1
  }))
}

const scored = {
  login: "me",
  ovr: 78,
  rarity: "gold",
  position: "Frontend",
  title: { stat: "act", rarity: "gold", variant: 0 },
  claimedCountry: "TR",
  verified: true,
  stats: { act: { key: "act", value: 87, raw: 87, summary: {}, parts: [] } },
  positionBreakdown: {},
  topRepos: [],
  archetype: {}
} as unknown as ScoredPlayer

describe("freezeSeason", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getFreezeInputs).mockResolvedValue([
      {
        login: "me",
        yearly: [{ year: 2025, total: 851 }],
        repoCommits: [{ repo: "virastack/start", commits: 40 }],
        languages: [{ name: "Crystal", share: 1 }],
        scored
      }
    ])
  })

  it("does nothing while the season is open", async () => {
    const row = await freezeSeason("me", 2026, { now: new Date("2026-12-31T23:59:00Z"), db: "app" })
    expect(row).toBeNull()
    expect(fetchSeasonCalendar).not.toHaveBeenCalled()
  })

  it("builds the row from GitHub's calendar for the year", async () => {
    vi.mocked(fetchSeasonCalendar).mockResolvedValue({
      githubId: 42,
      days: fullYear(2026),
      total: 365,
      reviews: 2
    })
    const row = await freezeSeason("me", 2026, { now: CLOSED, db: "app" })
    expect(row).toMatchObject({
      format: 1,
      githubId: 42,
      year: 2026,
      total: 365,
      reviews: 2,
      // Kept raw, so the summary picks the repos again on read.
      repoCommits: [{ repo: "virastack/start", commits: 40 }],
      // The year's languages are kept too: read later, the live repos would describe the next year.
      languages: [{ name: "Crystal", share: 1 }],
      card: {
        ovr: 78,
        rarity: "gold",
        position: "Frontend",
        claimedCountry: "TR",
        stats: { act: { key: "act", value: 87 } }
      }
    })
    // Read-time extras and the detail-only fields stay out of the frozen card.
    expect(row?.card).not.toHaveProperty("verified")
    expect(row?.card).not.toHaveProperty("topRepos")
    expect(row?.counts).toHaveLength(365)
  })

  it("never writes from a dev server", async () => {
    vi.mocked(fetchSeasonCalendar).mockResolvedValue({
      githubId: 42,
      days: fullYear(2026),
      total: 365,
      reviews: 0
    })
    await freezeSeason("me", 2026, { now: CLOSED, db: "app" })
    // Vitest runs with DEV set, the same as `pnpm dev`.
    expect(insertFrozenSeason).not.toHaveBeenCalled()
  })

  it("refuses a calendar with missing days", async () => {
    vi.mocked(fetchSeasonCalendar).mockResolvedValue({
      githubId: 42,
      days: fullYear(2026).slice(1),
      total: 364,
      reviews: 0
    })
    expect(await freezeSeason("me", 2026, { now: CLOSED, db: "app" })).toBeNull()
  })
})

describe("freezeClosedSeasons", () => {
  const calendar = (githubId: number) => ({
    githubId,
    days: fullYear(2026),
    total: 365,
    reviews: 0
  })
  const RUSH = Date.parse("2027-01-01T00:10:00Z")
  const LATER = Date.parse("2027-01-05T10:10:00Z")

  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.mocked(getFreezeInputs).mockImplementation(async (logins) =>
      logins.map((login) => ({ login, yearly: [], repoCommits: [], languages: [], scored }))
    )
  })

  it("waits for the year's last refresh before freezing anything", async () => {
    vi.mocked(pendingCatchUp).mockResolvedValueOnce(30)
    const result = await freezeClosedSeasons(2026, { clock: () => RUSH })
    expect(result.waiting).toBe(30)
    expect(getUnfrozenLogins).not.toHaveBeenCalled()
  })

  it("skips the database entirely while the season is open", async () => {
    const result = await freezeClosedSeasons(2026, {
      clock: () => Date.parse("2026-12-31T23:59:00Z")
    })
    expect(result.frozen).toEqual([])
    expect(getUnfrozenLogins).not.toHaveBeenCalled()
  })

  it("freezes more players a run on the first day than later in January", async () => {
    vi.mocked(getUnfrozenLogins).mockResolvedValue([])
    await freezeClosedSeasons(2026, { clock: () => RUSH })
    expect(getUnfrozenLogins).toHaveBeenCalledWith(2026, 120)

    vi.mocked(getUnfrozenLogins).mockClear()
    await freezeClosedSeasons(2026, { clock: () => LATER })
    expect(getUnfrozenLogins).toHaveBeenCalledWith(2026, 40)
  })

  it("asks GitHub for ten players at a time and freezes each one it got back", async () => {
    const logins = Array.from({ length: 12 }, (_, index) => `p${index}`)
    vi.mocked(getUnfrozenLogins).mockResolvedValue(logins)
    vi.mocked(fetchSeasonCalendars).mockImplementation(
      async (batch) =>
        // GitHub no longer knows p3.
        new Map(
          batch.filter((login) => login !== "p3").map((login, index) => [login, calendar(index)])
        )
    )
    const result = await freezeClosedSeasons(2026, { clock: () => RUSH })
    expect(fetchSeasonCalendars).toHaveBeenCalledTimes(2)
    expect(vi.mocked(fetchSeasonCalendars).mock.calls[0]?.[0]).toHaveLength(10)
    expect(result.failed).toEqual(["p3"])
    expect(result.frozen).toHaveLength(11)
  })

  it("stops at a rate limit and leaves the rest for the next run", async () => {
    const logins = Array.from({ length: 25 }, (_, index) => `p${index}`)
    vi.mocked(getUnfrozenLogins).mockResolvedValue(logins)
    vi.mocked(fetchSeasonCalendars)
      .mockImplementationOnce(async (batch) => new Map(batch.map((login) => [login, calendar(1)])))
      .mockRejectedValueOnce(new GithubError("limit", "rate-limit"))
    const result = await freezeClosedSeasons(2026, { clock: () => RUSH })
    expect(result.frozen).toHaveLength(10)
    expect(result.failed).toHaveLength(10)
    expect(result.skipped).toBe(5)
  })
})

describe("createViewFreezer", () => {
  const row = { login: "me", year: 2026 } as unknown as FrozenSeason

  function setup({ waiting = 0 } = {}) {
    let now = CLOSED.getTime()
    const freeze = vi.fn<typeof freezeSeason>(async () => row)
    const pending = vi.fn(async () => waiting)
    const onView = createViewFreezer({ freeze, pending, clock: () => now })
    return {
      freeze,
      pending,
      onView,
      advance: (ms: number) => {
        now += ms
      }
    }
  }

  it("shares one GitHub lookup between simultaneous visits", async () => {
    const { freeze, onView } = setup()
    const results = await Promise.all([1, 2, 3].map(() => onView("Me", 2026, CLOSED)))
    expect(results).toEqual([row, row, row])
    expect(freeze).toHaveBeenCalledTimes(1)
  })

  it("leaves a season that didn't freeze to the job for half an hour", async () => {
    const { freeze, onView, advance } = setup()
    freeze.mockResolvedValue(null)
    expect(await onView("me", 2026, CLOSED)).toBeNull()
    advance(29 * 60_000)
    expect(await onView("me", 2026, CLOSED)).toBeNull()
    expect(freeze).toHaveBeenCalledTimes(1)
    advance(2 * 60_000)
    await onView("me", 2026, CLOSED)
    expect(freeze).toHaveBeenCalledTimes(2)
  })

  it("doesn't ask again soon after a freeze, even if the row isn't read back", async () => {
    const { freeze, onView } = setup()
    expect(await onView("me", 2026, CLOSED)).toBe(row)
    expect(await onView("me", 2026, CLOSED)).toBeNull()
    expect(freeze).toHaveBeenCalledTimes(1)
  })

  it("keeps a failed refresh check for a few minutes", async () => {
    const { freeze, pending, onView } = setup()
    pending.mockRejectedValueOnce(new Error("db down"))
    await expect(onView("me", 2026, CLOSED)).rejects.toThrow("db down")
    await expect(onView("other", 2026, CLOSED)).rejects.toThrow("db down")
    expect(pending).toHaveBeenCalledTimes(1)
    expect(freeze).not.toHaveBeenCalled()
  })

  it("pauses every page's freeze after a rate limit", async () => {
    const { freeze, onView, advance } = setup()
    freeze.mockRejectedValueOnce(new GithubError("limit", "rate-limit"))
    await expect(onView("me", 2026, CLOSED)).rejects.toThrow("limit")
    expect(await onView("other", 2026, CLOSED)).toBeNull()
    expect(freeze).toHaveBeenCalledTimes(1)
    advance(16 * 60_000)
    expect(await onView("other", 2026, CLOSED)).toBe(row)
  })

  it("freezes nothing before the year's last refresh is done", async () => {
    const { freeze, pending, onView, advance } = setup({ waiting: 3 })
    expect(await onView("me", 2026, CLOSED)).toBeNull()
    expect(await onView("other", 2026, CLOSED)).toBeNull()
    // The answer is reused for a few minutes, so visits don't count stale cards each time.
    expect(pending).toHaveBeenCalledTimes(1)
    pending.mockResolvedValue(0)
    advance(6 * 60_000)
    expect(await onView("me", 2026, CLOSED)).toBe(row)
    expect(freeze).toHaveBeenCalledTimes(1)
  })

  it("does nothing outside January", async () => {
    const { freeze, pending, onView } = setup()
    expect(await onView("me", 2026, new Date("2027-02-02T00:00:00Z"))).toBeNull()
    expect(freeze).not.toHaveBeenCalled()
    expect(pending).not.toHaveBeenCalled()
  })
})
