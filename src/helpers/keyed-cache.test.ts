import { describe, expect, it, vi } from "vitest"

import { createKeyedCache } from "@/helpers/keyed-cache"

const setup = (max = 10, ttlMs = 1000) => {
  let now = 0
  const cache = createKeyedCache<string>({ max, ttlMs, clock: () => now })
  return {
    cache,
    advance: (ms: number) => {
      now += ms
    }
  }
}

describe("createKeyedCache", () => {
  it("answers the same key and version from memory", async () => {
    const { cache } = setup()
    const load = vi.fn(async () => "a")

    expect(await cache.get("k", "1", load)).toBe("a")
    expect(await cache.get("k", "1", load)).toBe("a")
    expect(load).toHaveBeenCalledTimes(1)
  })

  it("loads again when the version changes", async () => {
    const { cache } = setup()
    const load = vi.fn().mockResolvedValueOnce("a").mockResolvedValueOnce("b")

    await cache.get("k", "1", load)
    expect(await cache.get("k", "2", load)).toBe("b")
    expect(load).toHaveBeenCalledTimes(2)
  })

  it("loads again once the value is too old", async () => {
    const { cache, advance } = setup(10, 1000)
    const load = vi.fn().mockResolvedValueOnce("a").mockResolvedValueOnce("b")

    await cache.get("k", "1", load)
    advance(999)
    expect(await cache.get("k", "1", load)).toBe("a")
    advance(1)
    expect(await cache.get("k", "1", load)).toBe("b")
    expect(load).toHaveBeenCalledTimes(2)
  })

  it("lets `ttlFor` give each value its own life", async () => {
    let now = 0
    const cache = createKeyedCache<string | null>({
      max: 10,
      ttlMs: 1000,
      ttlFor: (value) => (value ? 1000 : 100),
      clock: () => now
    })
    const missing = vi.fn(async () => null)
    const found = vi.fn(async () => "a")

    await cache.get("m", "1", missing)
    await cache.get("f", "1", found)
    now = 99
    await cache.get("m", "1", missing)
    expect(missing).toHaveBeenCalledTimes(1)
    now = 100
    await cache.get("m", "1", missing)
    await cache.get("f", "1", found)
    expect(missing).toHaveBeenCalledTimes(2)
    expect(found).toHaveBeenCalledTimes(1)
  })

  it("shares one load between calls arriving together", async () => {
    const { cache } = setup()
    let resolve: (value: string) => void = () => {}
    const load = vi.fn(() => new Promise<string>((done) => (resolve = done)))

    const first = cache.get("k", "1", load)
    const second = cache.get("k", "1", load)
    resolve("a")

    expect(await Promise.all([first, second])).toEqual(["a", "a"])
    expect(load).toHaveBeenCalledTimes(1)
  })

  it("returns but does not store a value `keep` turns down", async () => {
    const { cache } = setup()
    const load = vi.fn(async () => "skip")
    const keep = (value: string) => value !== "skip"

    expect(await cache.get("k", "1", load, keep)).toBe("skip")
    expect(await cache.get("k", "1", load, keep)).toBe("skip")
    expect(load).toHaveBeenCalledTimes(2)
  })

  it("does not store a rejected load and tries again next time", async () => {
    const { cache } = setup()
    const load = vi.fn().mockRejectedValueOnce(new Error("down")).mockResolvedValueOnce("a")

    await expect(cache.get("k", "1", load)).rejects.toThrow("down")
    expect(await cache.get("k", "1", load)).toBe("a")
    expect(load).toHaveBeenCalledTimes(2)
  })

  it("drops the least recently used key once max is passed, and a hit refreshes the order", async () => {
    const { cache } = setup(2)
    const loads = {
      a: vi.fn(async () => "a"),
      b: vi.fn(async () => "b"),
      c: vi.fn(async () => "c")
    }

    await cache.get("a", "1", loads.a)
    await cache.get("b", "1", loads.b)
    // `a` is now the most recent, so `b` goes when `c` arrives.
    await cache.get("a", "1", loads.a)
    await cache.get("c", "1", loads.c)

    await cache.get("a", "1", loads.a)
    await cache.get("c", "1", loads.c)
    expect(loads.a).toHaveBeenCalledTimes(1)
    expect(loads.c).toHaveBeenCalledTimes(1)
    await cache.get("b", "1", loads.b)
    expect(loads.b).toHaveBeenCalledTimes(2)
  })
})
