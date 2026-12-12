import { afterEach, describe, expect, it, vi } from "vitest"

import type { Viewer } from "@/server/session.server"
import { requireEligibleViewer, requireViewer } from "@/server/viewer-guard.server"

const getCurrentViewer = vi.fn<() => Promise<Viewer | null>>()
vi.mock("@/server/viewer.server", () => ({ getCurrentViewer: () => getCurrentViewer() }))

const viewer = (eligible: boolean) => ({ login: "octocat", eligible }) as Viewer

describe("viewer guard", () => {
  afterEach(() => getCurrentViewer.mockReset())

  it("refuses a request without a session", async () => {
    getCurrentViewer.mockResolvedValue(null)

    await expect(requireViewer()).rejects.toThrow("account:signed-out")
    await expect(requireEligibleViewer()).rejects.toThrow("account:signed-out")
  })

  it("lets an unverified viewer through only where verification is not needed", async () => {
    const unverified = viewer(false)
    getCurrentViewer.mockResolvedValue(unverified)

    await expect(requireViewer()).resolves.toBe(unverified)
    await expect(requireEligibleViewer()).rejects.toThrow("account:not-eligible")
  })

  it("returns the verified viewer as read from the session", async () => {
    const verified = viewer(true)
    getCurrentViewer.mockResolvedValue(verified)

    await expect(requireViewer()).resolves.toBe(verified)
    await expect(requireEligibleViewer()).resolves.toBe(verified)
  })
})
