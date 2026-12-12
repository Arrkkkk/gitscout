import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { ListPlayer, ScoredPlayer } from "@/types/player.types"

import { toListPlayer } from "@/helpers/list-player"

import { cachedImage, drawnCard } from "@/features/og/server/image-cache.server"

const store = vi.hoisted(() => new Map<string, unknown>())
const design = vi.hoisted(() => ({ version: 1 }))

vi.mock("@vercel/functions", () => ({
  getCache: () => ({
    get: (key: string) => Promise.resolve(store.get(key)),
    set: (key: string, value: unknown) => {
      store.set(key, value)
      return Promise.resolve()
    }
  })
}))

vi.mock("@/helpers/card/og-version", () => ({
  get OG_DESIGN_VERSION() {
    return design.version
  }
}))

const PNG = new Uint8Array([137, 80, 78, 71, 0, 255])
const SOURCE = { name: "player", locale: "en" as const, data: { login: "octocat" } }

const draws = (complete = true) => vi.fn(() => Promise.resolve({ png: PNG, complete }))

describe("cachedImage", () => {
  beforeEach(() => {
    store.clear()
    design.version = 1
    vi.stubEnv("DEV", false)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("draws once and then serves the stored bytes", async () => {
    const draw = draws()
    expect(await cachedImage(SOURCE, draw)).toMatchObject({ hit: false, complete: true })
    const second = await cachedImage(SOURCE, draw)
    expect(second).toMatchObject({ hit: true, complete: true })
    expect([...second.png]).toEqual([...PNG])
    expect(draw).toHaveBeenCalledTimes(1)
  })

  it("draws again for another language, picture, data or design", async () => {
    const draw = draws()
    await cachedImage(SOURCE, draw)
    await cachedImage({ ...SOURCE, locale: "tr" }, draw)
    await cachedImage({ ...SOURCE, name: "badge-full" }, draw)
    await cachedImage({ ...SOURCE, data: { login: "torvalds" } }, draw)
    design.version = 2
    await cachedImage(SOURCE, draw)
    expect(draw).toHaveBeenCalledTimes(5)
  })

  it("does not keep a picture with a missing avatar", async () => {
    const draw = draws(false)
    expect((await cachedImage(SOURCE, draw)).complete).toBe(false)
    expect(await cachedImage(SOURCE, draw)).toMatchObject({ hit: false, complete: false })
    expect(store.size).toBe(0)
    expect(draw).toHaveBeenCalledTimes(2)
  })

  it("always draws in development", async () => {
    vi.stubEnv("DEV", true)
    const draw = draws()
    await cachedImage(SOURCE, draw)
    await cachedImage(SOURCE, draw)
    expect(draw).toHaveBeenCalledTimes(2)
    expect((await cachedImage(SOURCE, draws(false))).complete).toBe(false)
  })
})

describe("drawnCard", () => {
  const player = {
    login: "octocat",
    name: "Octocat",
    avatarUrl: "https://avatars.githubusercontent.com/u/1",
    title: { stat: "act", rarity: "gold", variant: 0 },
    stats: { act: { key: "act", value: 85 }, imp: { key: "imp", value: 70 } },
    fetchedAt: "2026-11-29T00:00:00Z"
  } as unknown as ListPlayer

  it("names a full card and its list form alike, so either can key a preview", () => {
    const scored = {
      ...player,
      positionBreakdown: { repoCount: 1, pythonAsData: false, roles: [], languages: [] },
      topRepos: [],
      archetype: { rarity: "gold", strengths: ["act"], growth: [] },
      stats: {
        act: { key: "act", value: 85, raw: 85, summary: { key: "act" }, parts: [] },
        imp: { key: "imp", value: 70, raw: 70, summary: { key: "imp" }, parts: [] }
      }
    } as unknown as ScoredPlayer
    expect(drawnCard(toListPlayer(scored))).toEqual(drawnCard(scored))
  })

  it("ignores what the picture does not show", () => {
    const today = { ...player, birthdayToday: true } as ListPlayer
    expect(drawnCard(today)).toEqual(drawnCard(player))
  })

  it("follows the refresh time, verification, country and stat values", () => {
    const base = JSON.stringify(drawnCard(player))
    const changes: ListPlayer[] = [
      { ...player, fetchedAt: "2026-12-06T00:00:00Z" },
      { ...player, verified: true },
      { ...player, country: "TR" },
      { ...player, stats: { ...player.stats, act: { key: "act", value: 86 } } }
    ]
    for (const changed of changes) expect(JSON.stringify(drawnCard(changed))).not.toBe(base)
  })
})
