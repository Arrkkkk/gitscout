import { describe, expect, it, vi } from "vitest"

import { createSharedSnapshot } from "@/server/shared-snapshot.server"
import type { Snapshot } from "@/server/shared-snapshot.server"

const MINUTE = 60_000

/** A fake shared cache and clock; every `server()` has its own memory. */
function setup() {
  const state: { now: number; shared: Snapshot<string[]> | null } = {
    now: 10 * 60 * MINUTE,
    shared: null
  }
  const loadFull = vi.fn(async (_previous: string[] | null) => ["full"])
  const update = vi.fn(async (data: string[], _since: Date) => [...data, "change"])
  const server = () =>
    createSharedSnapshot<string[]>({
      freshMs: 5 * MINUTE,
      fullMs: 60 * MINUTE,
      read: async () => state.shared,
      write: async (snapshot) => {
        state.shared = snapshot
      },
      loadFull,
      update,
      shareMs: 20 * MINUTE,
      clock: () => state.now,
      random: () => 0
    })
  return { state, loadFull, update, server }
}

describe("createSharedSnapshot", () => {
  it("reads the database once for any number of servers", async () => {
    const { loadFull, update, server } = setup()

    await server().get()
    expect((await server().get()).data).toEqual(["full"])

    expect(loadFull).toHaveBeenCalledTimes(1)
    expect(update).not.toHaveBeenCalled()
  })

  it("shares one load between simultaneous requests", async () => {
    const { loadFull, server } = setup()
    const one = server()

    await Promise.all([one.get(), one.get(), one.get()])

    expect(loadFull).toHaveBeenCalledTimes(1)
  })

  it("asks only for changes once the copy is no longer fresh", async () => {
    const { state, loadFull, update, server } = setup()
    const one = server()
    const { at } = await one.get()
    state.now += 6 * MINUTE

    expect((await one.get()).data).toEqual(["full", "change"])

    expect(loadFull).toHaveBeenCalledTimes(1)
    expect(update.mock.lastCall?.[1].getTime()).toBeLessThan(at)
  })

  it("shares an update only once the shared copy is old enough", async () => {
    const { state, server } = setup()
    const one = server()
    await one.get()
    const shared = state.shared
    state.now += 6 * MINUTE
    await one.get()
    expect(state.shared).toBe(shared)

    state.now += 20 * MINUTE
    await one.get()
    expect(state.shared?.data).toEqual(["full", "change", "change"])
  })

  it("takes another server's full copy instead of reading everything", async () => {
    const { state, loadFull, server } = setup()
    const one = server()
    await one.get()
    state.now += 61 * MINUTE
    await server().get()
    await one.get()

    expect(loadFull).toHaveBeenCalledTimes(2)
  })

  it("reads everything again when the full copy is too old", async () => {
    const { state, loadFull, server } = setup()
    const one = server()
    await one.get()
    state.now += 61 * MINUTE

    await one.get()

    expect(loadFull).toHaveBeenCalledTimes(2)
    expect(loadFull.mock.lastCall?.[0]).toEqual(["full"])
  })

  it("looks at the database right after a change of its own", async () => {
    const { update, server } = setup()
    const one = server()
    await one.get()
    one.markStale()

    expect((await one.get()).data).toEqual(["full", "change"])
    await one.get()

    expect(update).toHaveBeenCalledTimes(1)
  })

  it("does not trust a load that began before the change", async () => {
    const { loadFull, update, server } = setup()
    const one = server()
    loadFull.mockImplementationOnce(async () => {
      one.markStale()
      return ["full"]
    })
    const first = one.get()
    await first

    expect((await one.get()).data).toEqual(["full", "change"])
    expect(update).toHaveBeenCalledTimes(1)
  })

  it("recovers after a failed read", async () => {
    const { state, update, server } = setup()
    const one = server()
    await one.get()
    state.now += 6 * MINUTE
    update.mockRejectedValueOnce(new Error("down"))

    await expect(one.get()).rejects.toThrow("down")
    expect((await one.get()).data).toEqual(["full", "change"])
  })
})
