import { getRequest, setResponseHeader } from "@tanstack/react-start/server"
import { dangerouslyDeleteByTag, invalidateByTag } from "@vercel/functions"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { cacheServerFnAnswer, playerCacheTag, purgePlayerPages } from "@/server/cdn-cache.server"

vi.mock("@tanstack/react-start/server", () => ({
  getRequest: vi.fn(),
  setResponseHeader: vi.fn()
}))

vi.mock("@vercel/functions", () => ({
  dangerouslyDeleteByTag: vi.fn(async () => {}),
  invalidateByTag: vi.fn(async () => {})
}))

describe("purgePlayerPages", () => {
  beforeEach(() => vi.clearAllMocks())

  it("tags by lowercase login", () => {
    expect(playerCacheTag("Ada")).toBe("player-ada")
  })

  it("marks refreshed cards stale once per player", async () => {
    await purgePlayerPages(["Ada", "ada", "bob"], "refresh")

    expect(invalidateByTag).toHaveBeenCalledExactlyOnceWith(["player-ada", "player-bob"])
    expect(dangerouslyDeleteByTag).not.toHaveBeenCalled()
  })

  it("deletes the page after an owner's edit", async () => {
    await purgePlayerPages(["ada"], "delete")

    expect(dangerouslyDeleteByTag).toHaveBeenCalledExactlyOnceWith(["player-ada"])
  })

  it("splits long lists into batches", async () => {
    await purgePlayerPages(
      Array.from({ length: 130 }, (_, index) => `p${index}`),
      "refresh"
    )

    expect(invalidateByTag).toHaveBeenCalledTimes(3)
  })

  it("does nothing for no players", async () => {
    await purgePlayerPages([], "refresh")

    expect(invalidateByTag).not.toHaveBeenCalled()
  })

  it("reports a failed purge instead of throwing", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    vi.mocked(invalidateByTag).mockRejectedValueOnce(new Error("429"))

    await expect(purgePlayerPages(["ada"], "refresh")).resolves.toBeUndefined()
    expect(error).toHaveBeenCalledOnce()
    error.mockRestore()
  })
})

describe("cacheServerFnAnswer", () => {
  beforeEach(() => vi.clearAllMocks())

  const requestWith = (headers: Record<string, string>) =>
    vi
      .mocked(getRequest)
      .mockReturnValue(new Request("https://gitscout.io/_serverFn/x", { headers }))

  it("lets the CDN keep the app's own RPC answer, with its tags", () => {
    requestWith({ "x-tsr-serverfn": "true" })

    cacheServerFnAnswer({ maxAgeSeconds: 600, tags: ["player-ada"] })

    expect(setResponseHeader).toHaveBeenCalledWith(
      "Vercel-CDN-Cache-Control",
      "max-age=600, stale-while-revalidate=86400"
    )
    expect(setResponseHeader).toHaveBeenCalledWith("Vercel-Cache-Tag", "player-ada")
  })

  it("leaves server rendering and other callers alone", () => {
    requestWith({})

    cacheServerFnAnswer({ maxAgeSeconds: 600 })

    expect(setResponseHeader).not.toHaveBeenCalled()
  })
})
