import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { ListPlayer, ScoredPlayer } from "@/types/player.types"

import { getCacheableProfiles, getChangedAt, getProfile } from "@/server/player-store.server"
import type { CacheableProfile, Profile } from "@/server/player-store.server"
import { readShared, writeShared } from "@/server/shared-cache.server"

vi.mock("@/server/player-store.server", () => ({
  getCacheableProfiles: vi.fn(),
  getChangedAt: vi.fn(async () => null),
  getProfile: vi.fn()
}))
vi.mock("@/env.server", () => ({ serverEnv: {}, usesSampleData: false }))
vi.mock("@/server/shared-cache.server", () => ({
  readShared: vi.fn(async () => null),
  writeShared: vi.fn(async () => {})
}))

const profile = (login: string, name: string): Profile => ({
  player: { login, name, ovr: 80 } as ScoredPlayer,
  dreamTeam: [],
  seasons: []
})

const player = (login: string, extra: Partial<ListPlayer> = {}) =>
  ({ login, ...extra }) as ListPlayer

const list = (extra: Partial<{ fullAt: number; changedAt: Record<string, number> }> = {}) => ({
  fullAt: 0,
  players: [player("Ada", { claimedCountry: "TR", verified: true })],
  changedAt: {},
  ...extra
})

describe("cachedProfile", () => {
  beforeEach(() => {
    vi.resetModules()
    vi.clearAllMocks()
    vi.mocked(getCacheableProfiles).mockResolvedValue({
      profiles: { ada: profile("Ada", "kept") },
      complete: true
    })
    vi.mocked(getProfile).mockResolvedValue(profile("Ada", "live"))
  })

  const load = async () => (await import("@/server/profile-cache.server")).cachedProfile

  it("answers repeat visits from the group", async () => {
    const cachedProfile = await load()
    await cachedProfile("ada", list())

    expect((await cachedProfile("ADA", list()))?.player.name).toBe("kept")
    expect(getCacheableProfiles).toHaveBeenCalledTimes(1)
    expect(getProfile).not.toHaveBeenCalled()
  })

  it("reads a player whose change the list hasn't seen yet", async () => {
    vi.mocked(getCacheableProfiles)
      .mockResolvedValueOnce({ profiles: { ada: profile("Ada", "kept") }, complete: true })
      .mockResolvedValueOnce({ profiles: { ada: profile("Ada", "changed") }, complete: true })
    const cachedProfile = await load()
    await cachedProfile("ada", list())
    vi.mocked(getChangedAt).mockResolvedValueOnce(Date.now() + 10 * 60_000)

    expect((await cachedProfile("ada", list()))?.player.name).toBe("changed")
  })

  it("reads a player that changed after the group was read", async () => {
    vi.mocked(getCacheableProfiles)
      .mockResolvedValueOnce({ profiles: { ada: profile("Ada", "kept") }, complete: true })
      .mockResolvedValueOnce({ profiles: { ada: profile("Ada", "changed") }, complete: true })
    const cachedProfile = await load()
    const result = await cachedProfile("ada", list({ changedAt: { ada: Date.now() } }))

    expect(result?.player.name).toBe("changed")
    expect(getCacheableProfiles).toHaveBeenLastCalledWith(["ada"])
    expect(getProfile).not.toHaveBeenCalled()
  })

  it("reads a player the group leaves out", async () => {
    vi.mocked(getCacheableProfiles)
      .mockResolvedValueOnce({ profiles: {}, complete: true })
      .mockResolvedValueOnce({ profiles: { ada: profile("Ada", "single") }, complete: true })
    const cachedProfile = await load()

    expect((await cachedProfile("ada", list()))?.player.name).toBe("single")
    expect(getCacheableProfiles).toHaveBeenLastCalledWith(["ada"])
    expect(getProfile).not.toHaveBeenCalled()
  })

  it("reads a changed player once for many views", async () => {
    const cachedProfile = await load()
    const changed = list({ changedAt: { ada: Date.now() } })
    await cachedProfile("ada", changed)
    await cachedProfile("ADA", changed)

    // One read for the group, one for the changed player.
    expect(getCacheableProfiles).toHaveBeenCalledTimes(2)
    expect(getProfile).not.toHaveBeenCalled()
  })

  it("shares a changed player's read with servers that start later", async () => {
    const shared = new Map<string, unknown>()
    vi.mocked(writeShared).mockImplementation(async (key, value) => {
      shared.set(key, value)
    })
    vi.mocked(readShared).mockImplementation(async (key) => shared.get(key) ?? null)
    try {
      const changed = list({ changedAt: { ada: Date.now() } })
      await (
        await load()
      )("ada", changed)
      vi.resetModules()
      await (
        await load()
      )("ada", changed)

      // One read for the group and one for the changed player, both shared with the second server.
      expect(getCacheableProfiles).toHaveBeenCalledTimes(2)
    } finally {
      vi.mocked(writeShared).mockImplementation(async () => {})
      vi.mocked(readShared).mockImplementation(async () => null)
    }
  })

  it("reads a changed player again after the next change", async () => {
    const cachedProfile = await load()
    const first = Date.now()
    await cachedProfile("ada", list({ changedAt: { ada: first } }))
    await cachedProfile("ada", list({ changedAt: { ada: first + 1000 } }))

    expect(getCacheableProfiles).toHaveBeenCalledTimes(3)
  })

  it("asks the database about an unknown login", async () => {
    vi.mocked(getProfile).mockResolvedValue(null)
    const cachedProfile = await load()

    expect(await cachedProfile("nobody", list())).toBeNull()
    expect(getCacheableProfiles).not.toHaveBeenCalled()
  })

  it("takes country and verification from a newer list", async () => {
    const cachedProfile = await load()
    const result = await cachedProfile("ada", list({ fullAt: Date.now() + 60_000 }))

    expect(result?.player).toMatchObject({ name: "kept", claimedCountry: "TR", verified: true })
  })
})

describe("cachedProfile on special days", () => {
  const HOUR = 60 * 60_000

  const dayProfile = (
    day: CacheableProfile["day"],
    extra: Partial<ScoredPlayer> = { verified: true }
  ): CacheableProfile => ({
    player: { login: "Ada", name: "kept", ovr: 80, stats: {}, ...extra } as ScoredPlayer,
    dreamTeam: [],
    seasons: [],
    ...(day ? { day } : {})
  })

  const birthday = { birthMonthDay: "05-10", utcOffsetMinutes: 0, female: false }
  const woman = { birthMonthDay: null, utcOffsetMinutes: null, female: true }

  const at = (iso: string) => vi.setSystemTime(new Date(iso))

  const serve = (stored: CacheableProfile) =>
    vi.mocked(getCacheableProfiles).mockResolvedValue({ profiles: { ada: stored }, complete: true })

  beforeEach(() => {
    vi.resetModules()
    vi.clearAllMocks()
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.mocked(getProfile).mockResolvedValue(profile("Ada", "live"))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const load = async () => (await import("@/server/profile-cache.server")).cachedProfile

  it("shows the birthday card on the day only, from a group built the day before", async () => {
    const stored = dayProfile(birthday)
    serve(stored)
    const cachedProfile = await load()

    at("2027-05-09T22:00:00Z")
    expect((await cachedProfile("ada", list()))?.player.birthdayToday).toBeUndefined()
    at("2027-05-10T12:00:00Z")
    expect((await cachedProfile("ada", list()))?.player.birthdayToday).toBe(true)
    at("2027-05-10T21:00:00Z")
    expect((await cachedProfile("ada", list()))?.player.birthdayToday).toBe(true)

    expect(getCacheableProfiles).toHaveBeenCalledTimes(1)
    expect(getProfile).not.toHaveBeenCalled()
    // The group entry is left as it was stored: no flag sticks to it.
    expect(stored.player).not.toHaveProperty("birthdayToday")
    expect(stored.day).toEqual(birthday)
  })

  it("drops the birthday card the next day, from a group built on the birthday", async () => {
    serve(dayProfile(birthday))
    const cachedProfile = await load()

    at("2027-05-10T08:00:00Z")
    expect((await cachedProfile("ada", list()))?.player.birthdayToday).toBe(true)
    at("2027-05-11T07:00:00Z")
    expect((await cachedProfile("ada", list()))?.player).not.toHaveProperty("birthdayToday")

    expect(getCacheableProfiles).toHaveBeenCalledTimes(1)
    expect(getProfile).not.toHaveBeenCalled()
  })

  it("shows the Women's Day card on 8 March only", async () => {
    serve(dayProfile(woman))
    const cachedProfile = await load()

    at("2027-03-07T12:00:00Z")
    expect((await cachedProfile("ada", list()))?.player).not.toHaveProperty("womensDayToday")
    at("2027-03-08T10:00:00Z")
    expect((await cachedProfile("ada", list()))?.player.womensDayToday).toBe(true)

    expect(getCacheableProfiles).toHaveBeenCalledTimes(1)
    expect(getProfile).not.toHaveBeenCalled()
  })

  it("never hands out the day inputs", async () => {
    serve(dayProfile(birthday))
    const cachedProfile = await load()
    at("2027-05-10T12:00:00Z")

    const result = await cachedProfile("ada", list())
    expect(result).not.toHaveProperty("day")
    expect(result?.player).not.toHaveProperty("day")
    expect(JSON.stringify(result)).not.toContain("birthMonthDay")
  })

  it("keeps the day inputs through the shared cache's schema", async () => {
    at("2027-05-10T12:00:00Z")
    const group = {
      at: Date.now(),
      expires: Date.now() + HOUR,
      profiles: { ada: dayProfile(birthday) }
    }
    vi.mocked(readShared).mockImplementationOnce(async (_key, schema) => schema.parse(group))
    const cachedProfile = await load()

    const result = await cachedProfile("ada", list())
    expect(result?.player.birthdayToday).toBe(true)
    expect(result).not.toHaveProperty("day")
    expect(getCacheableProfiles).not.toHaveBeenCalled()
    expect(getProfile).not.toHaveBeenCalled()
  })

  it("stores groups under the current format", async () => {
    serve(dayProfile(birthday))
    const cachedProfile = await load()
    at("2027-05-10T12:00:00Z")
    await cachedProfile("ada", list())

    expect(readShared).toHaveBeenCalledWith(
      expect.stringMatching(/^profiles:.+\.4:\d+$/),
      expect.anything()
    )
    expect(writeShared).toHaveBeenCalledWith(
      expect.stringMatching(/^profiles:.+\.4:\d+$/),
      expect.anything(),
      expect.any(Number)
    )
  })

  it("shows no special day to an unverified card", async () => {
    serve(dayProfile(birthday, {}))
    const cachedProfile = await load()
    at("2027-05-10T12:00:00Z")

    const unverified = list({ fullAt: 0 })
    unverified.players = [player("Ada")]
    expect((await cachedProfile("ada", unverified))?.player).not.toHaveProperty("birthdayToday")
  })

  it("works out a changed player's flags on each day it is shown", async () => {
    const stored = dayProfile(birthday)
    vi.mocked(getCacheableProfiles)
      .mockResolvedValueOnce({ profiles: {}, complete: true })
      .mockResolvedValueOnce({ profiles: { ada: stored }, complete: true })
    const cachedProfile = await load()

    at("2027-05-09T20:00:00Z")
    const changed = list({ changedAt: { ada: Date.now() } })
    expect((await cachedProfile("ada", changed))?.player).not.toHaveProperty("birthdayToday")
    at("2027-05-10T12:00:00Z")
    const result = await cachedProfile("ada", changed)
    expect(result?.player.birthdayToday).toBe(true)
    expect(result).not.toHaveProperty("day")
    expect(JSON.stringify(result)).not.toContain("birthMonthDay")

    expect(getCacheableProfiles).toHaveBeenCalledTimes(2)
    expect(getProfile).not.toHaveBeenCalled()
    expect(stored.player).not.toHaveProperty("birthdayToday")
  })

  it("lets a newer list override a changed player's country and verification", async () => {
    vi.mocked(getCacheableProfiles)
      .mockResolvedValueOnce({ profiles: {}, complete: true })
      .mockResolvedValueOnce({ profiles: { ada: dayProfile(birthday) }, complete: true })
    const cachedProfile = await load()
    at("2027-05-10T12:00:00Z")
    const changedAt = { ada: Date.now() }

    const same = await cachedProfile("ada", list({ changedAt }))
    expect(same?.player).toMatchObject({ verified: true, birthdayToday: true })

    const newer = list({ changedAt, fullAt: Date.now() + HOUR })
    newer.players = [player("Ada", { claimedCountry: "DE" })]
    const result = await cachedProfile("ada", newer)
    expect(result?.player).toMatchObject({ claimedCountry: "DE" })
    expect(result?.player.verified).toBeUndefined()
    expect(result?.player.birthdayToday).toBeUndefined()
    expect(getCacheableProfiles).toHaveBeenCalledTimes(2)
  })

  it("reads a changed player again after a day", async () => {
    vi.mocked(getCacheableProfiles)
      .mockResolvedValueOnce({ profiles: {}, complete: true })
      .mockResolvedValueOnce({ profiles: { ada: dayProfile(undefined) }, complete: true })
      .mockResolvedValueOnce({ profiles: { ada: dayProfile(undefined) }, complete: true })
    // The longest spread keeps the group alive past the day, so the last read is the changed player's.
    const random = vi.spyOn(Math, "random").mockReturnValue(1)
    const cachedProfile = await load()
    at("2027-05-10T12:00:00Z")
    const changed = list({ changedAt: { ada: Date.now() } })

    await cachedProfile("ada", changed)
    at("2027-05-11T11:00:00Z")
    await cachedProfile("ada", changed)
    expect(getCacheableProfiles).toHaveBeenCalledTimes(2)
    at("2027-05-11T12:00:01Z")
    await cachedProfile("ada", changed)
    expect(getCacheableProfiles).toHaveBeenCalledTimes(3)
    expect(getCacheableProfiles).toHaveBeenLastCalledWith(["ada"])
    expect(getProfile).not.toHaveBeenCalled()
    random.mockRestore()
  })

  it("asks about a card waiting to be rescored at most once a minute, reading each view live", async () => {
    vi.mocked(getCacheableProfiles).mockResolvedValue({ profiles: {}, complete: false })
    const cachedProfile = await load()
    at("2027-05-10T12:00:00Z")

    expect((await cachedProfile("ada", list()))?.player.name).toBe("live")
    at("2027-05-10T12:00:30Z")
    expect((await cachedProfile("ada", list()))?.player.name).toBe("live")
    // The group once, then one single read for both views.
    expect(vi.mocked(getCacheableProfiles).mock.calls).toEqual([[["ada"]], [["ada"]]])
    expect(getProfile).toHaveBeenCalledTimes(2)

    at("2027-05-10T12:01:01Z")
    await cachedProfile("ada", list())
    expect(getCacheableProfiles).toHaveBeenCalledTimes(3)
    expect(getProfile).toHaveBeenCalledTimes(3)
  })

  it("drops the flags once a newer list says the card is no longer verified", async () => {
    serve(dayProfile(birthday))
    const cachedProfile = await load()
    at("2027-05-10T12:00:00Z")

    const revoked = list({ fullAt: Date.now() + HOUR })
    revoked.players = [player("Ada")]
    expect((await cachedProfile("ada", revoked))?.player.birthdayToday).toBeUndefined()
  })
})
