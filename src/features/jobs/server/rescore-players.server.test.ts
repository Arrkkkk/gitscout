import { beforeEach, describe, expect, it, vi } from "vitest"

import { RESCORE } from "@/constants/scoring.constants"

import { rescoreOutdatedPlayers } from "@/features/jobs/server/rescore-players.server"
import { getOutdatedLogins, rescorePlayers } from "@/server/player-write-store.server"

vi.mock("@/server/player-write-store.server", () => ({
  getOutdatedLogins: vi.fn(),
  rescorePlayers: vi.fn()
}))

describe("rescoreOutdatedPlayers", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.spyOn(console, "error").mockImplementation(() => {})
  })

  it("does nothing when every card is current", async () => {
    vi.mocked(getOutdatedLogins).mockResolvedValue([])

    expect(await rescoreOutdatedPlayers()).toEqual({ status: "done", rescored: 0 })
    expect(rescorePlayers).not.toHaveBeenCalled()
  })

  it("works through batches without retrying a card that could not be rescored", async () => {
    vi.mocked(getOutdatedLogins)
      .mockResolvedValueOnce(["a", "broken"])
      .mockResolvedValueOnce(["b"])
      .mockResolvedValue([])
    vi.mocked(rescorePlayers).mockResolvedValue(1)

    expect(await rescoreOutdatedPlayers()).toEqual({ status: "done", rescored: 2 })
    expect(vi.mocked(getOutdatedLogins).mock.lastCall?.[1]).toEqual(["a", "broken", "b"])
  })

  it("stops when the time is up", async () => {
    let now = 0
    vi.mocked(getOutdatedLogins).mockResolvedValue(["a"])
    vi.mocked(rescorePlayers).mockImplementation(async () => {
      now += RESCORE.timeBudgetMs
      return 1
    })

    expect(await rescoreOutdatedPlayers(() => now)).toEqual({ status: "out-of-time", rescored: 1 })
  })

  it("reports a failure instead of throwing", async () => {
    vi.mocked(getOutdatedLogins).mockRejectedValue(new Error("timeout"))

    expect(await rescoreOutdatedPlayers()).toEqual({ status: "failed", rescored: 0 })
  })
})
